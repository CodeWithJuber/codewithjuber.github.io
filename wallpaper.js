window.setupWallpaper = function ({ readPref, savePref, setPaper, wallpaper }) {
  const host = document.querySelector('.own-wallpaper');
  if (!host) return;
  host.innerHTML = '<label class="wallpaper-upload">Choose your image<input type="file" accept="image/png,image/jpeg,image/webp"></label><label class="custom-choice" hidden><input type="radio" name="scenery" value="custom"><span>My image</span></label><button type="button" class="wallpaper-remove" hidden>Remove image</button><p role="status"></p>';
  const gallery = document.querySelector('.backgrounds');
  for (const [value, title] of [['aurora', 'Aurora'], ['orbit-grid', 'Orbit grid'], ['dunes', 'Dunes']]) {
    const label = document.createElement('label');
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'scenery';
    radio.value = value;
    const caption = document.createElement('span');
    caption.textContent = title;
    label.append(radio, caption);
    gallery.append(label);
  }
  const options = document.createElement('div');
  options.className = 'wallpaper-options';
  options.innerHTML = '<label>Image fit<select id="wall-fit" data-pref><option value="cover">Fill</option><option value="contain">Fit</option><option value="auto">Original size</option></select></label><label>Image position<select id="wall-position" data-pref><option value="center">Center</option><option value="left">Left</option><option value="right">Right</option><option value="top">Top</option><option value="bottom">Bottom</option></select></label><label>Wallpaper blur<input type="range" id="wall-blur" data-pref min="0" max="20" step="1" value="0"><output for="wall-blur">0 px</output></label>';
  host.after(options);
  window.updateWallpaperOptions = () => {
    const fit = options.querySelector('#wall-fit').value;
    const position = options.querySelector('#wall-position').value;
    const blur = options.querySelector('#wall-blur').value;
    const image = ['observatory','dubai','custom','system'].includes(document.body.dataset.paper);
    options.querySelector('#wall-fit').closest('label').hidden = !image;
    options.querySelector('#wall-position').closest('label').hidden = !image;
    document.body.style.setProperty('--wall-fit', fit);
    document.body.style.setProperty('--wall-position', position);
    document.body.style.setProperty('--wall-blur', blur + 'px');
    options.querySelector('output').textContent = blur + ' px';
  };
  const input = host.querySelector('input[type=file]');
  const choice = host.querySelector('.custom-choice');
  const radio = choice.querySelector('input');
  const remove = host.querySelector('button');
  const status = host.querySelector('[role=status]');
  function show(data) {
    const valid = typeof data === 'string' && /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(data) && data.length < 1800000;
    choice.hidden = remove.hidden = !valid;
    for (const target of [wallpaper, document.querySelector('.pref-preview')]) {
      if (valid) target.style.setProperty('--custom-wallpaper', `url("${data}")`);
      else target.style.removeProperty('--custom-wallpaper');
    }
    return valid;
  }
  show(readPref('custom-wallpaper'));
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 10000000) {
      status.textContent = 'Choose a PNG, JPEG or WebP image under 10 MB.'; input.value = ''; return;
    }
    let url;
    input.disabled = remove.disabled = true;
    status.textContent = 'Preparing wallpaper…';
    try {
      url = URL.createObjectURL(file);
      const image = new Image();
      image.src = url;
      await image.decode();
      if (!image.naturalWidth || !image.naturalHeight) throw new Error('Invalid image');
      const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas unavailable');
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const data = canvas.toDataURL('image/jpeg', .78);
      if (!data.startsWith('data:image/jpeg;base64,') || data.length >= 1800000) throw new Error('Image too large');
      show(data);
      const saved = savePref('custom-wallpaper', data);
      if (saved) savePref('paper', 'custom');
      radio.checked = true;
      setPaper('custom');
      status.textContent = saved ? 'Wallpaper saved in this browser.' : 'Storage is full. This wallpaper only applies in this tab.';
    } catch { status.textContent = 'Could not use this image. Try another file.'; }
    finally {
      if (url) URL.revokeObjectURL(url);
      input.disabled = remove.disabled = false;
      input.value = '';
    }
  });
  remove.addEventListener('click', () => {
    savePref('custom-wallpaper', '');
    show('');
    if (document.body.dataset.paper === 'custom') { savePref('paper', 'system'); setPaper('system'); }
    status.textContent = 'Custom wallpaper removed.';
  });
};
