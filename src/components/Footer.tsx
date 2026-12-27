import { catalog } from '../data/catalog'
import { tierLines } from '../lib/checkout'
import { hoursLines } from '../lib/hours'
import { formatBRL } from '../lib/pricing'
import { Logo } from './bits'

export function Footer() {
  const { store, updatedAt } = catalog
  return (
    <footer className="footer" id="loja">
      <div className="wrap footer-in">
        <div>
          <Logo />
          <p>Pedidos e informações também no <a href={store.officialUrl} target="_blank" rel="noopener">canal oficial da loja</a>{store.instagram && <> e no <a href={store.instagram} target="_blank" rel="noopener">Instagram</a></>}.</p>
        </div>
        {store.units.map((u) => (
          <div key={u.id}>
            <h2>{u.name}</h2>
            {u.address && <p>{u.address}</p>}
            {u.whatsapp && !catalog.demo && <p><a href={`https://wa.me/${u.whatsapp}`} target="_blank" rel="noopener">Tirar dúvidas no WhatsApp</a></p>}
          </div>
        ))}
        {store.units.map((u) => u.hours.length > 0 && <div key={u.id}><h2>Horário</h2>{hoursLines(u).map((l) => <p key={l}>{l}</p>)}</div>)}
        {store.units.map((u) => u.deliveryTiers && (
          <div key={u.id}><h2>Entrega por distância</h2>{tierLines(u).map((l) => <p key={l}>{l}</p>)}{u.minOrder && <p>Pedido mínimo: {formatBRL(u.minOrder)}</p>}</div>
        ))}
        {store.payments.length > 0 && <div><h2>Pagamento</h2><p>{store.payments.join(', ')}</p></div>}
      </div>
      <p className="wrap footer-note">
        {updatedAt && `Preços conferidos em ${updatedAt.split('-').reverse().join('/')}. `}
        Fotos e ilustrações são representações. A montagem final pode variar.
      </p>
      <p className="wrap footer-credit">Desenvolvido por Arthur Fernandes</p>
    </footer>
  )
}
