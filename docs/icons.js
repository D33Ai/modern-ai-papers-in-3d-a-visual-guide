const paths = {
  network:'<circle cx="4" cy="6" r="2"/><circle cx="4" cy="18" r="2"/><circle cx="12" cy="12" r="2.5"/><circle cx="20" cy="12" r="2"/><path d="m6 7 4 4m-4 6 4-4m5-1h3"/>',
  tokens:'<path d="m3 8 7-4 7 4-7 4zm0 0v7l7 4 7-4V8m-7 4v7M16 14l5-3v7l-5 3"/>',
  transformer:'<path d="M3 6h5m8 0h5M3 18h5m8 0h5M7 3h10v6H7zM7 15h10v6H7zM10 9v6m4-6v6"/>',
  training:'<path d="M4 4v16h16M7 8l4 5 4 2 5 1"/><circle cx="7" cy="8" r="1.1"/><circle cx="15" cy="15" r="1.1"/>',
  book: '<path d="M3 4.5c3.5-1 6-.6 9 1 3-1.6 5.5-2 9-1v14c-3.5-1-6-.6-9 1-3-1.6-5.5-2-9-1zM12 5.5v14"/>',
  document:'<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 12h6M9 15h6"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.6 2.6 0 1 1 4.2 2c-1.3.8-1.8 1.5-1.8 2.7M12 17h.01"/>',
  cube:'<path d="m3.5 7.2 8.5-4.6 8.5 4.6v9.5L12 21.4l-8.5-4.7zM4 7.5l8 4.5 8-4.5M12 12v9"/>',
  resnet:'<path d="m2.5 8 9.5-5.5L21.5 8 12 13.5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  attention:'<circle cx="5" cy="7" r="2.4"/><circle cx="18.5" cy="4.5" r="2.3"/><circle cx="16.5" cy="19" r="2.5"/><path d="m7.3 6.6 8.7-1.7m1.9 2.1-1.1 9.5M6.7 9l8 8"/>',
  bert:'<path d="M6 4H3v16h3m12-16h3v16h-3"/><circle cx="8.5" cy="12" r=".8"/><circle cx="12" cy="12" r=".8"/><circle cx="15.5" cy="12" r=".8"/>',
  scaling:'<path d="M3 3v17h18M6 15l5-5 3 2 6-7"/>',
  gpt3:'<path d="M3 5h18v12H9l-5 4v-4H3zM7 9h10M7 12h6"/>',
  diffusion:'<circle cx="12" cy="12" r="2"/><circle cx="5" cy="6" r="1"/><circle cx="17" cy="5" r="1.1"/><circle cx="20" cy="13" r=".9"/><circle cx="16" cy="19" r="1.4"/><circle cx="6" cy="17" r="1.2"/><circle cx="3" cy="11" r=".5"/><circle cx="11" cy="3" r=".6"/>',
  lora:'<path d="M4 4h7v16H4zM14 4h6v7h-6zM14 14h6v6h-6z"/>',
  rlhf:'<path d="M3 8h4v12H3zM7 18l3 2h7.3a2 2 0 0 0 2-1.7l1.4-8A2 2 0 0 0 18.7 8h-5l.6-3.3C14.7 2 12.5 2 12 3l-5 7"/>',
  external:'<path d="M13 4h7v7M20 4 10 14M10 5H5v15h14v-6"/>',
  idea:'<path d="M9 17h6m-5.5 3h5M9 15c0-2.8-3-3.3-3-6.8a6 6 0 1 1 12 0c0 3.5-3 4-3 6.8z"/>',
  sliders:'<path d="M3 7h7m5 0h6M3 17h3m5 0h10"/><circle cx="12.5" cy="7" r="2.5"/><circle cx="8.5" cy="17" r="2.5"/>',
  play:'<path fill="currentColor" stroke="none" d="m6 3 15 9L6 21z"/>',
  pause:'<path fill="currentColor" stroke="none" d="M5 4h5v16H5zm9 0h5v16h-5z"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',
  expand:'<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
  collapse:'<path d="M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5"/>',
  reset:'<path d="M3 10a9 9 0 1 1 1.7 7M3 4v6h6"/>',
  orbit:'<ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(-27 12 12)"/><circle cx="12" cy="12" r="3"/>',
  flask:'<path d="M9 3h6M10 3v6L4 19a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2L14 9V3M7.4 15h9.2"/>',
  function:'<path d="M17 4c-4-2-6.3 1.5-7 6.3l-.9 6.2c-.6 4-2 5.4-5.1 4.2M6.6 11.5h8.6m2.2 2.8 4 5m-.4-5-3.4 5"/>',
  chevronDown:'<path d="m6 9 6 6 6-6"/>', close:'<path d="m6 6 12 12M18 6 6 18"/>'
};
export function icon(name) {
  const alias = {data:'book',neuron:'network',backprop:'resnet',generation:'gpt3',vision:'cube',multimodal:'attention',families:'cube'};
  return '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' + (paths[name] || paths[alias[name]] || paths.cube) + '</svg>';
}
