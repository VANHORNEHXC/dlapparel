"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowUpRight, Menu, Minus, Plus, ShoppingBag, X } from "lucide-react";
import type { Product, Settings } from "@/lib/store";
import { money } from "@/lib/format";
import { themeStyles } from "@/lib/theme";

type CartItem = { productId: string; size: string; color: string; quantity: number };
const key = "dla_cart_v1";

export default function Storefront({ products, settings }: { products: Product[]; settings: Settings }) {
  const [selected, setSelected] = useState<Product | null>(null);
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [drawer, setDrawer] = useState(false);
  const [filter, setFilter] = useState("Todo");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState<{ id: string; total: number } | null>(null);
  // Restore the browser cart after hydration so server and client render the same initial HTML.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { try { const saved = JSON.parse(localStorage.getItem(key) || "[]"); if (Array.isArray(saved)) setCart(saved); } catch {} }, []);
  useEffect(() => { localStorage.setItem(key, JSON.stringify(cart)); }, [cart]);
  const categories = ["Todo", ...new Set(products.map(p => p.category))];
  const visible = filter === "Todo" ? products : products.filter(p => p.category === filter);
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  const detailed = useMemo(() => cart.map(item => ({ ...item, product: products.find(p => p.id === item.productId) })).filter(item => item.product), [cart, products]);
  const total = detailed.reduce((sum, item) => sum + (item.product?.price || 0) * item.quantity, 0);
  const featured = products.find(p => p.featured) || products[0];
  const whatsapp = settings.whatsapp.replace(/\D/g, "");

  function openProduct(product: Product) { setSelected(product); setSize(product.sizes[0] || ""); setColor(product.colors[0] || ""); setError(""); }
  function add() {
    if (!selected || !size || !color) return;
    if (!selected.madeToOrder && (selected.stock[size] || 0) <= 0) { setError("Esta talla está agotada."); return; }
    setCart(previous => {
      const found = previous.find(item => item.productId === selected.id && item.size === size && item.color === color);
      if (found) return previous.map(item => item === found ? { ...item, quantity: Math.min(item.quantity + 1, 10) } : item);
      return [...previous, { productId: selected.id, size, color, quantity: 1 }];
    });
    setSelected(null); setDrawer(true);
  }
  function quantity(item: CartItem, delta: number) {
    setCart(previous => previous.map(current => current.productId === item.productId && current.size === item.size && current.color === item.color ? { ...current, quantity: current.quantity + delta } : current).filter(current => current.quantity > 0));
  }
  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSubmitting(true); setError("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        customerName: form.get("customerName"), customerPhone: form.get("customerPhone"), customerCity: form.get("customerCity"), notes: form.get("notes") || "", items: cart,
      }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudo enviar la solicitud");
      setSuccess(result); setCart([]);
    } catch (err) { setError(err instanceof Error ? err.message : "Error al enviar"); }
    finally { setSubmitting(false); }
  }

  return <div className="store-theme" style={themeStyles(settings.theme)}>
    <div className="announcement">{settings.announcement}</div>
    <header className="site-header">
      <button className="icon-button mobile-menu-button" aria-label="Abrir menú" onClick={() => setMobileMenu(!mobileMenu)}><Menu size={21} /></button>
      <nav className={`main-nav ${mobileMenu ? "open" : ""}`} aria-label="Principal">
        <a href="#coleccion" onClick={() => setMobileMenu(false)}>Colección</a><a href="#historia" onClick={() => setMobileMenu(false)}>Nuestra esencia</a><a href="#medidas" onClick={() => setMobileMenu(false)}>Guía de tallas</a>
      </nav>
      <a className="wordmark" href="#inicio" aria-label="Daiana Layos Apparel inicio"><span>daiana layos</span><small>APPAREL</small></a>
      <div className="header-actions"><button className="bag-button" onClick={() => { setDrawer(true); setSuccess(null); }} aria-label={`Abrir bolsa con ${count} artículos`}><ShoppingBag size={20} strokeWidth={1.4}/><span>{count}</span></button></div>
    </header>
    <main id="inicio">
      <section className="hero">
        <div className="hero-copy"><span className="eyebrow light">DAIANA LAYOS APPAREL · COLECCIÓN DE AUTOR</span><h1>{settings.heroTitle}</h1><p>{settings.heroText}</p><a className="light-link" href="#coleccion">Explorar colección <ArrowUpRight size={17}/></a></div>
        <div className="hero-image"><img src={featured?.image || "/catalog/afrodita.jpg"} alt="Modelo de la colección Daiana Layos Apparel" /></div>
        <div className="hero-vertical">PIEZAS DE AUTOR · HECHAS PARA TI</div>
      </section>
      <section id="coleccion" className="collection-section section-pad">
        <div className="section-head"><div><span className="eyebrow">LA COLECCIÓN</span><h2>Piezas que cuentan <em>tu historia</em></h2></div><p>Diseños de corsetería y prendas versátiles que celebran la autenticidad, la expresión y cada silueta.</p></div>
        <div className="filter-row" aria-label="Filtrar productos">{categories.map(category => <button key={category} className={filter === category ? "active" : ""} onClick={() => setFilter(category)}>{category}</button>)}</div>
        <div className="product-grid">{visible.map((product, index) => <button className="product-card" key={product.id} onClick={() => openProduct(product)}>
          <div className="product-image"><img src={product.image} alt={product.name} loading={index > 2 ? "lazy" : "eager"}/><span className="product-view">Ver pieza <ArrowUpRight size={17}/></span></div>
          <div className="product-info"><div><span className="product-category">{product.category}</span><h3>{product.name}</h3></div><span>{product.compareAtPrice && product.compareAtPrice > product.price && <del>{money(product.compareAtPrice)}</del>} {money(product.price)}</span></div>
        </button>)}</div>
      </section>
      <section id="historia" className="story-section"><div className="story-image"><img src={settings.storyImage} alt="Editorial Daiana Layos Apparel" loading="lazy"/></div><div className="story-copy"><span className="eyebrow">MÁS QUE UNA PRENDA</span><h2>{settings.storyTitle}</h2><p>{settings.storyText}</p><a href="#coleccion" className="text-link">Conoce las piezas <ArrowUpRight size={17}/></a></div></section>
      <section id="medidas" className="size-section section-pad"><div><span className="eyebrow">EL AJUSTE IMPORTA</span><h2>Encuentra tu talla</h2><p>{settings.sizeGuideText}</p><a className="text-link" href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer">Asesoría por WhatsApp <ArrowUpRight size={17}/></a></div><div className="size-table"><div className="size-table-head"><span>Talla</span><span>Contorno de busto</span></div>{[["XS", "82–87,5 cm"], ["S", "88–91,5 cm"], ["M", "92–95,5 cm"], ["L", "96–99,5 cm"], ["XL", "100–103,5 cm"]].map(row => <div key={row[0]}><span>{row[0]}</span><span>{row[1]}</span></div>)}</div></section>
    </main>
    <footer className="site-footer"><div><a className="wordmark footer-mark" href="#inicio"><span>daiana layos</span><small>APPAREL</small></a><p>Prendas de autor hechas para acompañar tu manera de ser.</p></div><div><h4>Explora</h4><a href="#coleccion">Colección</a><a href="#historia">Nuestra esencia</a><a href="#medidas">Guía de tallas</a></div><div><h4>Ayuda</h4><a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer">WhatsApp</a>{settings.contactEmail && <a href={`mailto:${settings.contactEmail}`}>Correo</a>}<p>{settings.shippingText}</p></div><div><h4>Síguenos</h4>{settings.instagram ? <a href={settings.instagram} target="_blank" rel="noreferrer">Instagram</a> : <span>Instagram próximamente</span>}</div><small className="copyright">© {new Date().getFullYear()} Daiana Layos Apparel</small></footer>

    {selected && <div className="overlay" onMouseDown={event => { if (event.target === event.currentTarget) setSelected(null); }}><div className="product-modal" role="dialog" aria-modal="true" aria-label={selected.name}><button className="close-button" onClick={() => setSelected(null)} aria-label="Cerrar"><X/></button><div className="modal-photo"><img src={selected.image} alt={selected.name}/></div><div className="modal-details"><span className="eyebrow">{selected.category} · PIEZA DE AUTOR</span><h2>{selected.name}</h2><p className="modal-price">{money(selected.price)}</p><p>{selected.description}</p><div className="option-group"><strong>Color <span>{color}</span></strong><div>{selected.colors.map(option => <button key={option} className={color === option ? "chosen" : ""} onClick={() => setColor(option)}>{option}</button>)}</div></div><div className="option-group"><strong>Talla <span>{size}</span></strong><div>{selected.sizes.map(option => <button key={option} className={size === option ? "chosen" : ""} onClick={() => setSize(option)} disabled={!selected.madeToOrder && (selected.stock[option] || 0) === 0}>{option}</button>)}</div></div><p className="made-note">{selected.madeToOrder ? "Confección bajo pedido · Confirmaremos el tiempo de entrega" : "Disponible para entrega según inventario"}</p>{error && <p className="form-error">{error}</p>}<button className="primary-button" onClick={add}>Agregar a la bolsa <ShoppingBag size={17}/></button></div></div></div>}

    {drawer && <div className="overlay drawer-overlay" onMouseDown={event => { if (event.target === event.currentTarget) setDrawer(false); }}><aside className="cart-drawer" role="dialog" aria-modal="true" aria-label="Bolsa de compras"><div className="drawer-head"><div><span className="eyebrow">TU SELECCIÓN</span><h2>La bolsa <small>({count})</small></h2></div><button className="icon-button" onClick={() => setDrawer(false)} aria-label="Cerrar bolsa"><X/></button></div>{success ? <div className="order-success"><span className="success-symbol">✓</span><h3>Solicitud recibida</h3><p>Tu pedido <strong>#{success.id}</strong> quedó registrado por {money(success.total)}. Te contactaremos para confirmar disponibilidad, confección, envío y pago.</p><a className="primary-button" href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`Hola, hice el pedido #${success.id} en la tienda Daiana Layos Apparel.`)}`} target="_blank" rel="noreferrer">Continuar por WhatsApp</a></div> : <>{detailed.length ? <><div className="cart-items">{detailed.map(item => <div className="cart-item" key={`${item.productId}-${item.size}-${item.color}`}><img src={item.product!.image} alt=""/><div><h3>{item.product!.name}</h3><p>{item.color} · {item.size}</p><strong>{money(item.product!.price * item.quantity)}</strong><div className="qty"><button onClick={() => quantity(item, -1)} aria-label="Quitar una unidad"><Minus size={14}/></button><span>{item.quantity}</span><button onClick={() => quantity(item, 1)} aria-label="Agregar una unidad"><Plus size={14}/></button></div></div></div>)}</div><div className="cart-summary"><span>Subtotal estimado</span><strong>{money(total)}</strong></div><p className="cart-note">El envío y el pago se coordinan después de confirmar tu solicitud.</p><form className="checkout-form" onSubmit={submitOrder}><h3>Solicitar pedido</h3><label>Nombre completo<input name="customerName" required minLength={2} autoComplete="name"/></label><label>WhatsApp<input name="customerPhone" type="tel" required minLength={7} autoComplete="tel"/></label><label>Ciudad<input name="customerCity" required minLength={2} autoComplete="address-level2"/></label><label>Notas o personalización<textarea name="notes" rows={3}/></label>{error && <p className="form-error">{error}</p>}<button className="primary-button" disabled={submitting}>{submitting ? "Enviando…" : "Enviar solicitud de pedido"}</button></form></> : <div className="empty-cart"><ShoppingBag size={38} strokeWidth={1}/><h3>Tu bolsa está vacía</h3><p>Descubre una pieza hecha para ti.</p><button className="primary-button" onClick={() => { setDrawer(false); document.getElementById("coleccion")?.scrollIntoView({ behavior: "smooth" }); }}>Explorar colección</button></div>}</>}</aside></div>}
  </div>;
}
