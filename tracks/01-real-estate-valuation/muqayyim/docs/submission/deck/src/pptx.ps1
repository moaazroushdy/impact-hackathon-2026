param([string]$Dir,[string]$Out,[string]$Png)
$L = Get-Content "$Dir\src\layout.json" -Raw -Encoding utf8 | ConvertFrom-Json
function C($a){ [int]($a[0] + 256*$a[1] + 65536*$a[2]) }
$K = 0.5
$app = New-Object -ComObject PowerPoint.Application
$pid0 = (Get-Process POWERPNT | Sort-Object StartTime | Select-Object -Last 1).Id; "powerpoint pid $pid0"
$p = $app.Presentations.Add(0); $p.PageSetup.SlideWidth = 960; $p.PageSetup.SlideHeight = 540; $p.LayoutDirection = 2
function Put-Text($tr, $x) {
  $tr.Text = -join ($x.runs | ForEach-Object { $_.t })
  $tr.Font.Name = $x.f; try { $tr.Font.NameComplexScript = $x.f } catch {}
  $tr.Font.Size = $x.s * $K
  $tr.ParagraphFormat.TextDirection = 2
  $tr.ParagraphFormat.Alignment = 3
  $pos = 1
  foreach ($r in $x.runs) { $n = $r.t.Length; if ($n -gt 0) { $q = $tr.Characters($pos, $n); $q.Font.Bold = $(if ($r.b) { -1 } else { 0 }); if ($r.t -ne "`v") { if ($r.h) { $q.ActionSettings(1).Hyperlink.Address = $r.h }; $q.Font.Color.RGB = C $r.c } }; $pos += $n }
}
$i = 0
foreach ($s in $L) {
  $i++; $sl = $p.Slides.Add($i, 12); $sl.FollowMasterBackground = 0; $sl.Background.Fill.Solid(); $sl.Background.Fill.ForeColor.RGB = C $s.bg
  foreach ($e in $s.items) {
    $x = $e.r[0]*$K; $y = $e.r[1]*$K; $w = $e.r[2]*$K; $h = $e.r[3]*$K
    switch ($e.k) {
      'box' { $o = $sl.Shapes.AddShape($(if ($e.rad -gt 8) {5} else {1}), $x,$y,$w,$h); $o.Fill.ForeColor.RGB = C $e.bg; if ($e.rad -gt 8) { $o.Adjustments.Item(1) = [single]($e.rad*$K/[Math]::Min($w,$h)) }; if ($e.line) { $o.Line.ForeColor.RGB = C $e.line; $o.Line.Weight = 0.75 } else { $o.Line.Visible = 0 }; $o.Shadow.Visible = 0 }
      'rule' { $o = $sl.Shapes.AddShape(1, $x+$w-$e.w*$K, $y, $e.w*$K, $h); $o.Fill.ForeColor.RGB = C $e.c; $o.Line.Visible = 0; $o.Shadow.Visible = 0 }
      'hline' { $o = $sl.Shapes.AddLine($x, $y, $x+$w, $y); $o.Line.ForeColor.RGB = C $e.c; $o.Line.Weight = $e.w*$K }
      'arrow' { $o = $sl.Shapes.AddLine($x+$w, $y+$h/2, $x+2, $y+$h/2); $o.Line.ForeColor.RGB = C @(138,86,20); $o.Line.Weight = 2; $o.Line.EndArrowheadStyle = 2 }
      'img' { $z = [Math]::Min($w/$e.nw, $h/$e.nh); $iw = $e.nw*$z; $ih = $e.nh*$z; $o = $sl.Shapes.AddPicture("$Dir\shots\$($e.src)", 0, -1, $x+($w-$iw)/2, $y+($h-$ih)/2, $iw, $ih); $o.AlternativeText = $e.alt; if ($e.src -notmatch 'svg|hero') { $o.Line.Visible = -1; $o.Line.Weight = 0.75; $o.Line.ForeColor.RGB = C @(198,210,208) } }
      'text' { $g = $(if ($e.cls -eq 'pg') {0} else {6}); $o = $sl.Shapes.AddTextbox(1, $x-$g, $y, $w+$g, $h); $f = $o.TextFrame; $f.AutoSize = 0; $f.WordWrap = -1; $f.MarginLeft=0;$f.MarginRight=0;$f.MarginTop=0;$f.MarginBottom=0; $f.VerticalAnchor = 3; Put-Text $f.TextRange $e; $f.TextRange.ParagraphFormat.LineRuleWithin = 0; $f.TextRange.ParagraphFormat.SpaceWithin = $e.lh*$K; if ($e.cls -eq 'pg') { $f.TextRange.ParagraphFormat.Alignment = 1 }; if ($e.cls -eq 'ul') { $f.VerticalAnchor = 1; $pf = $f.TextRange.ParagraphFormat; $pf.Bullet.Visible = -1; $pf.Bullet.Character = 8226; $pf.Bullet.UseTextColor = 0; $pf.Bullet.Font.Color.RGB = C @(138,86,20); $pf.LineRuleAfter = 0; $pf.SpaceAfter = $e.gap*$K; $p2 = $o.TextFrame2.TextRange.ParagraphFormat; $p2.LeftIndent = 20; $p2.FirstLineIndent = -20 }; $o.Left=$x-$g;$o.Top=$y;$o.Width=$w+$g;$o.Height=$h }
      'table' { $nr = $e.rows.Count; $nc = $e.rows[0].cells.Count; $o = $sl.Shapes.AddTable($nr,$nc,$x,$y,$w,$h); $t = $o.Table; $t.ApplyStyle('{2D5ABB26-0587-4C30-8999-92F81FD0307C}'); $t.TableDirection = 2
        for ($c=1;$c -le $nc;$c++) { $t.Columns.Item($c).Width = $e.rows[0].cells[$c-1].w*$K }
        for ($r=1;$r -le $nr;$r++) { for ($c=1;$c -le $nc;$c++) { $d = $e.rows[$r-1].cells[$c-1]; $cl = $t.Cell($r,$c); $f = $cl.Shape.TextFrame; $f.MarginLeft=7;$f.MarginRight=9;$f.MarginTop=$d.pt*$K*0.8;$f.MarginBottom=$d.pt*$K*0.8; Put-Text $f.TextRange $d; $f.TextRange.ParagraphFormat.LineRuleWithin = 0; $f.TextRange.ParagraphFormat.SpaceWithin = $d.lh*$K; $b = $cl.Borders.Item(3); $b.Visible = -1; $b.ForeColor.RGB = C @(198,210,208); $b.Weight = 0.75 }; $t.Rows.Item($r).Height = $e.rows[$r-1].h*$K }
        $o.Left=$x;$o.Top=$y; if ($o.Height -gt $h+3) { "table taller on $($s.id): $([int]$o.Height) vs $([int]$h)" } }
    }
  }
  if ($s.notes) { $sl.NotesPage.Shapes.Placeholders.Item(2).TextFrame.TextRange.Text = $s.notes }
}
$p.SaveAs($Out, 24); New-Item -ItemType Directory -Force $Png | Out-Null
for ($n=1;$n -le $i;$n++) { $p.Slides.Item($n).Export("$Png\$('{0:d2}' -f $n).png",'PNG',960,540) }
$p.Close(); if ($app.Presentations.Count -eq 0) { $app.Quit() }; "saved $i slides"
