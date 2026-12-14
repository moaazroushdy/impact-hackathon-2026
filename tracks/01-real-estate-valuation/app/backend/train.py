"""Train QIMA v3: rich features + ensemble + conformal calibration.

Protocol (honest, leakage-safe):
- Same fixed 80/20 holdout (seed 7) as v2 so before/after is comparable.
- Target encoding computed inside each training fold only.
- Ensemble LightGBM + HistGradientBoosting + ExtraTrees; weights chosen by
  5-fold CV inside train only. Monthly installment/dealScore/pricePerSqm
  excluded (derived from price = leakage).
- Conformal intervals from CV out-of-fold residuals; holdout coverage reported.
Artifacts: artifacts/model.pkl, metrics.json, shap.json
Run: python -m backend.train
"""
import json
import pathlib
import pickle
import random
import statistics

import lightgbm as lgb
import numpy as np
from sklearn.ensemble import ExtraTreesRegressor, HistGradientBoostingRegressor
from sklearn.model_selection import GroupKFold, KFold

from .data import CAT_FEATURES, feature_frame, load_listings, te_maps

ART = pathlib.Path(__file__).resolve().parents[1] / "artifacts"


def medape(y_true, y_pred):
    return float(np.median(np.abs(y_pred - y_true) / y_true) * 100)


def make_models(cat_idx):
    return {
        "lgb": lgb.LGBMRegressor(
            n_estimators=600, learning_rate=0.04, num_leaves=31,
            min_child_samples=15, subsample=0.85, subsample_freq=1,
            colsample_bytree=0.85, reg_lambda=2, verbosity=-1,
            random_state=7, n_jobs=4),
        "hgb": HistGradientBoostingRegressor(
            max_iter=500, learning_rate=0.05, max_leaf_nodes=31,
            min_samples_leaf=15, l2_regularization=1, random_state=7,
            categorical_features=cat_idx),
        "et": ExtraTreesRegressor(n_estimators=400, min_samples_leaf=3,
                                  n_jobs=4, random_state=7),
    }


def _numeric(df):
    d = df.copy()
    for c in CAT_FEATURES:
        d[c] = d[c].cat.codes.replace(-1, np.nan)
    return d


def _prep(rows, maps, cats):
    import pandas as pd
    df = feature_frame(rows, maps)
    for c in CAT_FEATURES:
        df[c] = pd.Categorical(df[c], categories=cats[c])
    return df


def predict_ensemble(models, weights, X):
    preds = {}
    for name, m in models.items():
        preds[name] = m.predict(_numeric(X) if name == "et" else X)
    return sum(weights[k] * preds[k] for k in weights), preds


def train():
    rows, dropped = load_listings()
    y = np.log(np.array([r["ppm_cash"] for r in rows]))
    full = feature_frame(rows, te_maps(rows, y))
    cats = {c: list(full[c].cat.categories) for c in CAT_FEATURES}
    cat_idx = [i for i, c in enumerate(full.columns) if c in CAT_FEATURES]

    idx = list(range(len(rows)))
    random.Random(7).shuffle(idx)
    cut = int(0.8 * len(idx))
    tr, te = idx[:cut], idx[cut:]

    # CV inside train: OOF per model -> ensemble weights + conformal quantiles
    oof = {k: np.zeros(len(tr)) for k in make_models(cat_idx)}
    for ftr, fva in KFold(5, shuffle=True, random_state=7).split(tr):
        itr = [tr[i] for i in ftr]
        iva = [tr[i] for i in fva]
        maps = te_maps([rows[i] for i in itr], y[itr])
        Xtr = _prep([rows[i] for i in itr], maps, cats)
        Xva = _prep([rows[i] for i in iva], maps, cats)
        for name, m in make_models(cat_idx).items():
            m.fit(_numeric(Xtr) if name == "et" else Xtr, y[itr])
            oof[name][fva] = m.predict(_numeric(Xva) if name == "et" else Xva)
    best = (1e9, None)
    for a in np.arange(0, 1.01, 0.1):
        for b in np.arange(0, 1.01 - a, 0.1):
            w = {"lgb": a, "hgb": b, "et": 1 - a - b}
            p = sum(w[k] * oof[k] for k in w)
            s = medape(np.exp(y[tr]), np.exp(p))
            if s < best[0]:
                best = (s, w)
    weights = {k: round(float(v), 2) for k, v in best[1].items()}
    oof_ens = sum(weights[k] * oof[k] for k in weights)
    resid = np.abs(oof_ens - y[tr])
    q80 = float(np.quantile(resid, 0.8, method="higher"))
    q90 = float(np.quantile(resid, 0.9, method="higher"))

    def fit_all(idxs):
        maps = te_maps([rows[i] for i in idxs], y[idxs])
        X = _prep([rows[i] for i in idxs], maps, cats)
        models = make_models(cat_idx)
        for name, m in models.items():
            m.fit(_numeric(X) if name == "et" else X, y[idxs])
        return models, maps, X

    hold_models, hold_maps, _ = fit_all(tr)
    Xte = _prep([rows[i] for i in te], hold_maps, cats)
    pred_log, _ = predict_ensemble(hold_models, weights, Xte)
    pred, true = np.exp(pred_log), np.exp(y[te])
    errs = np.abs(pred - true) / true

    def seg(key):
        groups = {}
        for i, pos in enumerate(te):
            groups.setdefault(rows[pos][key], []).append(float(errs[i]))
        return {k: dict(n=len(v), MedAPE_pct=round(100 * statistics.median(v), 1))
                for k, v in sorted(groups.items()) if len(v) >= 8}

    # unseen-compound grouped validation (LightGBM leg, honest stress test)
    groups = [r["compound"] for r in rows]
    oof_g = np.zeros(len(rows))
    for itr, iva in GroupKFold(5).split(rows, y, groups):
        maps = te_maps([rows[i] for i in itr], y[itr])
        m = make_models(cat_idx)["lgb"]
        m.fit(_prep([rows[i] for i in itr], maps, cats), y[itr])
        oof_g[iva] = m.predict(_prep([rows[i] for i in iva], maps, cats))

    metrics = dict(
        usable_rows=len(rows), dropped=dropped, train_n=len(tr),
        holdout_n=len(te),
        model="Ensemble LightGBM+HistGB+ExtraTrees, rich features, "
              "in-fold target encoding, conformal intervals",
        ensemble_weights=weights,
        cv_MedAPE_pct=round(float(best[0]), 1),
        MedAPE_pct=round(medape(true, pred), 1),
        within_10_pct=round(100 * float(np.mean(errs <= 0.10)), 1),
        within_15_pct=round(100 * float(np.mean(errs <= 0.15)), 1),
        within_25_pct=round(100 * float(np.mean(errs <= 0.25)), 1),
        log_resid_q80=round(q80, 3), log_resid_q90=round(q90, 3),
        conformal80_holdout_coverage_pct=round(
            100 * float(np.mean(np.abs(pred_log - y[te]) <= q80)), 1),
        conformal90_holdout_coverage_pct=round(
            100 * float(np.mean(np.abs(pred_log - y[te]) <= q90)), 1),
        unseen_compound_MedAPE_pct=round(medape(np.exp(y), np.exp(oof_g)), 1),
        before_MedAPE_pct=23.7,
        by_city=seg("city"), by_type=seg("ptype"), by_finish=seg("finish"),
        note="Holdout = real asking listings; asking != sale price. "
             "99% within +-1% is not achievable on asking data; see "
             "ACCURACY_99_PLAN_AR.md.")

    models, maps, Xall = fit_all(list(range(len(rows))))

    import shap
    explainer = shap.TreeExplainer(models["lgb"])
    shap_values = explainer.shap_values(Xall)
    importance = sorted(
        (dict(feature=f, mean_abs_shap=round(float(np.mean(np.abs(shap_values[:, j]))), 4))
         for j, f in enumerate(Xall.columns)),
        key=lambda d: -d["mean_abs_shap"])

    ART.mkdir(parents=True, exist_ok=True)
    with open(ART / "model.pkl", "wb") as fh:
        pickle.dump(dict(models=models, weights=weights, te_maps=maps,
                         categories=cats, q80=q80, q90=q90,
                         metrics=metrics, best_params=weights), fh)
    (ART / "metrics.json").write_text(
        json.dumps(metrics, ensure_ascii=False, indent=1), encoding="utf-8")
    (ART / "shap.json").write_text(json.dumps(
        dict(method="SHAP TreeExplainer on LightGBM leg, mean |SHAP| log EGP/m2",
             importance=importance), ensure_ascii=False, indent=1),
        encoding="utf-8")
    print(json.dumps(metrics, ensure_ascii=False, indent=1))
    return metrics


if __name__ == "__main__":
    train()
