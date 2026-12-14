"""Train QIMA model: Optuna hyperparameter optimization + LightGBM.

Protocol (honest, no leakage):
- Fixed 80/20 holdout (seed 7, same split as v2 prototype).
- Optuna (TPE) tunes LightGBM on 5-fold CV *inside the train split only*,
  objective = MedAPE on cash-equivalent EGP/m2.
- Final model refit on all usable rows with best params; holdout metrics are
  reported from a model that never saw the holdout.
- SHAP TreeExplainer global importance saved for the UI/API.
Artifacts: artifacts/model.pkl, metrics.json, optuna_study.json, shap.json
Run:  python -m backend.train [--trials 60]
"""
import argparse
import json
import math
import pathlib
import pickle
import random
import statistics

import lightgbm as lgb
import numpy as np
import optuna
from sklearn.model_selection import KFold

from .data import feature_frame, load_listings

ART = pathlib.Path(__file__).resolve().parents[1] / "artifacts"
optuna.logging.set_verbosity(optuna.logging.WARNING)


def medape(y_true, y_pred):
    return float(np.median(np.abs(y_pred - y_true) / y_true) * 100)


def make_model(params):
    return lgb.LGBMRegressor(objective="regression", verbosity=-1,
                             random_state=7, n_jobs=4, **params)


def train(trials=60):
    rows, dropped = load_listings()
    X = feature_frame(rows)
    y = np.log(np.array([r["ppm_cash"] for r in rows]))
    idx = list(range(len(rows)))
    random.Random(7).shuffle(idx)
    cut = int(0.8 * len(idx))
    tr_idx, te_idx = idx[:cut], idx[cut:]
    Xtr, ytr = X.iloc[tr_idx], y[tr_idx]
    Xte, yte = X.iloc[te_idx], y[te_idx]

    def objective(trial):
        params = dict(
            n_estimators=trial.suggest_int("n_estimators", 200, 1200),
            learning_rate=trial.suggest_float("learning_rate", 0.01, 0.12, log=True),
            num_leaves=trial.suggest_int("num_leaves", 7, 63),
            min_child_samples=trial.suggest_int("min_child_samples", 5, 60),
            subsample=trial.suggest_float("subsample", 0.6, 1.0),
            subsample_freq=1,
            colsample_bytree=trial.suggest_float("colsample_bytree", 0.6, 1.0),
            reg_alpha=trial.suggest_float("reg_alpha", 1e-3, 10.0, log=True),
            reg_lambda=trial.suggest_float("reg_lambda", 1e-3, 10.0, log=True))
        scores = []
        for fold_tr, fold_va in KFold(5, shuffle=True, random_state=7).split(Xtr):
            m = make_model(params)
            m.fit(Xtr.iloc[fold_tr], ytr[fold_tr])
            scores.append(medape(np.exp(ytr[fold_va]),
                                 np.exp(m.predict(Xtr.iloc[fold_va]))))
        return float(np.mean(scores))

    study = optuna.create_study(direction="minimize",
                                sampler=optuna.samplers.TPESampler(seed=7))
    study.optimize(objective, n_trials=trials, show_progress_bar=False)
    best = dict(study.best_params)

    holdout_model = make_model(best).fit(Xtr, ytr)
    pred_te = np.exp(holdout_model.predict(Xte))
    true_te = np.exp(yte)
    errs = np.abs(pred_te - true_te) / true_te
    resid = np.sort(np.abs(np.log(pred_te / true_te)))
    q80 = float(resid[int(0.8 * len(resid))])
    by_city = {}
    for i, pos in enumerate(te_idx):
        by_city.setdefault(rows[pos]["city"], []).append(float(errs[i]))
    metrics = dict(
        usable_rows=len(rows), dropped=dropped, train_n=len(tr_idx),
        holdout_n=len(te_idx), model="LightGBM (Optuna TPE, 5-fold CV in train)",
        MedAPE_pct=round(medape(true_te, pred_te), 1),
        within_15_pct=round(100 * float(np.mean(errs <= 0.15)), 1),
        within_25_pct=round(100 * float(np.mean(errs <= 0.25)), 1),
        log_resid_q80=round(q80, 3),
        by_city={c: dict(n=len(v), MedAPE_pct=round(100 * statistics.median(v), 1))
                 for c, v in sorted(by_city.items()) if len(v) >= 8},
        baseline_ridge_MedAPE_pct=23.8,
        note="Holdout = real asking listings; asking != sale price. "
             "Not transaction accuracy.")

    final = make_model(best).fit(X, y)

    import shap
    explainer = shap.TreeExplainer(final)
    shap_values = explainer.shap_values(X)
    importance = sorted(
        (dict(feature=f, mean_abs_shap=round(float(np.mean(np.abs(shap_values[:, j]))), 4))
         for j, f in enumerate(X.columns)),
        key=lambda d: -d["mean_abs_shap"])

    ART.mkdir(parents=True, exist_ok=True)
    with open(ART / "model.pkl", "wb") as fh:
        pickle.dump(dict(model=final, categories={c: list(X[c].cat.categories)
                                                  for c in X.columns
                                                  if str(X[c].dtype) == "category"},
                         q80=q80, metrics=metrics, best_params=best), fh)
    (ART / "metrics.json").write_text(json.dumps(metrics, ensure_ascii=False, indent=1),
                                      encoding="utf-8")
    (ART / "optuna_study.json").write_text(json.dumps(dict(
        optimizer="Optuna TPE", trials=trials,
        best_cv_MedAPE_pct=round(study.best_value, 2), best_params=best,
        trial_history=[dict(number=t.number, value=round(t.value, 2))
                       for t in study.trials if t.value is not None]),
        ensure_ascii=False, indent=1), encoding="utf-8")
    (ART / "shap.json").write_text(json.dumps(
        dict(method="SHAP TreeExplainer, mean |SHAP| on log EGP/m2",
             importance=importance), ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps(metrics, ensure_ascii=False, indent=1))
    print("Optuna best CV MedAPE:", round(study.best_value, 2), "params:", best)
    return metrics


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--trials", type=int, default=60)
    train(ap.parse_args().trials)
