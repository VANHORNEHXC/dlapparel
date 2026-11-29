"use client";

import { contrastRatio, defaultSiteTheme, themePresets, themeStyles, type SiteTheme } from "@/lib/theme";

function ColorField({ title, description, value, onChange }: { title: string; description: string; value: string; onChange: (value: string) => void }) {
  return <fieldset className="theme-color-field">
    <legend>{title}</legend>
    <div className="theme-color-control">
      <input type="color" aria-label={`Elegir ${title.toLowerCase()}`} value={value} onChange={event => onChange(event.target.value)} />
      <input key={value} type="text" aria-label={`${title}: código hexadecimal`} defaultValue={value} maxLength={7} spellCheck={false} onChange={event => {
        const next = event.target.value;
        if (/^#[0-9a-fA-F]{6}$/.test(next)) onChange(next.toLowerCase());
      }} onBlur={event => { event.currentTarget.value = value; }} />
    </div>
    <small>{description}</small>
  </fieldset>;
}

export default function ThemeEditor({ value, onChange }: { value: SiteTheme; onChange: (value: SiteTheme) => void }) {
  const ratio = contrastRatio(value.background, value.text);
  const readable = ratio >= 4.5;
  const change = (field: keyof SiteTheme, next: string | number) => onChange({ ...value, [field]: next });
  return <section className="theme-editor" aria-labelledby="theme-editor-title">
    <div className="theme-editor-heading">
      <div><span className="eyebrow">APARIENCIA</span><h2 id="theme-editor-title">Paleta de colores del sitio</h2><p>Los cambios se aplican a toda la tienda pública cuando guardas los ajustes.</p></div>
      <button type="button" className="secondary-button" onClick={() => onChange({ ...defaultSiteTheme })}>Restaurar estilo</button>
    </div>

    <div className="theme-color-grid">
      <ColorField title="Color de fondo" description="Base de tarjetas y superficies" value={value.background} onChange={next => change("background", next)} />
      <ColorField title="Color de textos" description="Títulos, párrafos y etiquetas" value={value.text} onChange={next => change("text", next)} />
      <ColorField title="Color de acento" description="Botones, enlaces y detalles" value={value.accent} onChange={next => change("accent", next)} />
    </div>

    <div className="theme-preset-row" aria-label="Paletas sugeridas">
      <span>Paletas sugeridas</span>
      {themePresets.map(preset => <button key={preset.name} type="button" onClick={() => onChange({ ...preset.theme })}>{preset.name}</button>)}
    </div>

    <div className="theme-controls">
      <label>Intensidad del relieve <strong>{value.relief}%</strong><input type="range" min="0" max="100" step="1" value={value.relief} onChange={event => change("relief", Number(event.target.value))} /><small>Controla cuánto se separan las sombras de la superficie.</small></label>
      <label>Contraste de las sombras <strong>{value.shadowContrast}%</strong><input type="range" min="0" max="100" step="1" value={value.shadowContrast} onChange={event => change("shadowContrast", Number(event.target.value))} /><small>Controla la diferencia entre el lado claro y el oscuro.</small></label>
    </div>

    <div className="theme-preview" style={themeStyles(value)}>
      <div className="theme-preview-copy"><span>VISTA PREVIA DE CONTRASTE</span><strong>Una pieza que acompaña tu forma de ser.</strong><small>Así se combinan el fondo y el texto.</small></div>
      <button type="button">Ejemplo botón</button>
    </div>
    <p className={`theme-contrast-note ${readable ? "good" : "poor"}`} role="status">Contraste del texto: <strong>{ratio.toFixed(1)}:1</strong> · {readable ? "Lectura adecuada" : "Elige colores con al menos 4.5:1 para guardar"}</p>
  </section>;
}
