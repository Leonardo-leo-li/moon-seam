(() => {
  const preset = readPreset(location.hash);
  if (!preset) return;
  document.getElementById('compare').href = './index.html' + presetLink(preset.pad, preset.extra);
  const pad = document.getElementById('pad');
  pad.value = preset.pad;
  document.getElementById('budget').value = preset.extra;
  pad.dispatchEvent(new Event('input'));
  document.getElementById('reset').onclick = () => location.replace('./planner.html');
})();
