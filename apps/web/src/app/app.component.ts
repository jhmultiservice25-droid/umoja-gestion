import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, CashSession, Product, Sale, StockMovement } from './api.service';

interface CartLine { product: Product; quantity: number; }
type PaymentMethod = 'CASH' | 'MOBILE_MONEY' | 'CARD' | 'BANK_TRANSFER';

@Component({
  selector: 'umoja-root',
  standalone: true,
  imports: [CommonModule, FormsModule, CurrencyPipe, DatePipe],
  template: `
  <div class="shell">
    <header class="topbar">
      <div class="brand"><span class="mark">U</span><div><strong>UMOJA GESTION</strong><small>Le commerce, simplement.</small></div></div>
      <div class="topbar-right"><span class="connection"><i></i> Espace de gestion</span><button class="top-action" (click)="refresh()">Actualiser</button></div>
    </header>

    <div class="workspace">
      <aside class="sidebar">
        <p class="nav-caption">ESPACE COMMERCIAL</p>
        <button [class.selected]="tab()==='dashboard'" (click)="tab.set('dashboard')"><span>▦</span> Tableau de bord</button>
        <button [class.selected]="tab()==='sales'" (click)="tab.set('sales')"><span>▣</span> Caisse / Vente</button>
        <button [class.selected]="tab()==='products'" (click)="tab.set('products')"><span>◫</span> Produits & stocks</button>
        <button [class.selected]="tab()==='cash'" (click)="tab.set('cash')"><span>◷</span> Sessions de caisse</button>
        <div class="sidebar-bottom"><strong>UMOJA TECH</strong><small>Former · Innover · Transformer</small><small class="version">Version de développement</small></div>
      </aside>

      <main class="main-content">
        @if (message()) { <div class="notice" [class.error]="isError()">{{ message() }}</div> }

        <section class="setup panel">
          <div class="setup-title"><div><span class="eyebrow">CONFIGURATION</span><h2>Votre établissement</h2><p class="muted">Identifiants temporaires réservés aux tests. Ils seront remplacés par une authentification sécurisée.</p></div><button class="text-button" (click)="setupVisible.set(!setupVisible())">{{ setupVisible() ? 'Masquer' : 'Configurer' }}</button></div>
          @if (setupVisible()) {
            <div class="setup-grid">
              <label>ID organisation<input [(ngModel)]="organizationId" placeholder="UUID organisation"></label>
              <label>ID établissement<input [(ngModel)]="siteId" placeholder="UUID établissement"></label>
              <label>ID utilisateur<input [(ngModel)]="userId" placeholder="UUID utilisateur"></label>
              <button (click)="saveContext()">Enregistrer et charger</button>
            </div>
          }
        </section>

        @if (tab()==='dashboard') {
          <section class="page-heading"><div><span class="eyebrow">VUE D'ENSEMBLE</span><h1>Tableau de bord</h1><p class="muted">Suivez l'activité de votre commerce en un coup d'œil.</p></div><button class="primary" (click)="tab.set('sales')">＋ Nouvelle vente</button></section>
          <section class="stats">
            <article class="stat panel"><div class="stat-icon blue">▣</div><span>Produits au catalogue</span><strong>{{ products().length }}</strong><small>Produits chargés</small></article>
            <article class="stat panel"><div class="stat-icon green">↗</div><span>Ventes du jour</span><strong>{{ todaySalesCount() }}</strong><small>Transactions enregistrées</small></article>
            <article class="stat panel"><div class="stat-icon gold">₣</div><span>Chiffre d'affaires du jour</span><strong>{{ todayRevenue() | number:'1.0-2' }}</strong><small>Montant des ventes chargées aujourd'hui</small></article>
            <article class="stat panel"><div class="stat-icon violet">◷</div><span>État de la caisse</span><strong class="status-value">{{ activeSession() ? 'Ouverte' : 'Fermée' }}</strong><small>{{ activeSession() ? 'Une session est en cours' : 'Aucune session ouverte' }}</small></article>
          </section>
          <div class="dashboard-grid">
            <section class="panel content">
              <div class="section-heading"><div><h2>Dernières ventes</h2><p class="muted">Les opérations récentes de votre établissement.</p></div><button class="text-button" (click)="tab.set('sales')">Voir la caisse →</button></div>
              <div class="table-wrap"><table><thead><tr><th>Référence</th><th>Date</th><th>Montant</th></tr></thead><tbody>
                @for (sale of sales().slice(0,6); track sale.id) { <tr><td><strong>{{ sale.receiptNumber }}</strong></td><td>{{ sale.createdAt | date:'short' }}</td><td class="amount">{{ sale.total | number:'1.2-2' }}</td></tr> }
                @empty { <tr><td colspan="3" class="empty">Aucune vente enregistrée pour le moment.</td></tr> }
              </tbody></table></div>
            </section>
            <section class="panel content quick-panel"><h2>Accès rapide</h2><button class="quick-link" (click)="tab.set('sales')"><span class="quick-icon">▣</span><span><strong>Encaisser une vente</strong><small>Ouvrir l'interface de caisse</small></span><b>→</b></button><button class="quick-link" (click)="tab.set('products')"><span class="quick-icon">◫</span><span><strong>Ajouter un produit</strong><small>Enrichir votre catalogue</small></span><b>→</b></button><button class="quick-link" (click)="tab.set('cash')"><span class="quick-icon">◷</span><span><strong>Gérer la caisse</strong><small>Ouverture et clôture</small></span><b>→</b></button></section>
          </div>
          <section class="panel content low-stock"><div class="section-heading"><div><h2>Stock à surveiller</h2><p class="muted">Produits dont la quantité disponible est faible.</p></div><button class="text-button" (click)="tab.set('products')">Gérer les stocks →</button></div>
            @for (product of lowStockProducts(); track product.id) { <div class="stock-alert"><span>{{ product.name }}</span><strong>{{ stockFor(product) }} {{ product.unit }}</strong></div> }
            @if (lowStockProducts().length===0) { <p class="empty">Aucun produit en stock faible (seuil indicatif : 5 unités).</p> }
          </section>
        }

        @if (tab()==='sales') {
          <section class="page-heading"><div><span class="eyebrow">POINT DE VENTE</span><h1>Caisse / Nouvelle vente</h1><p class="muted">Sélectionnez les articles, vérifiez le panier et encaissez.</p></div><span class="session-pill" [class.closed]="!activeSession()">{{ activeSession() ? '● Caisse ouverte' : '○ Caisse fermée' }}</span></section>
          @if (!activeSession()) { <div class="warning-banner">La caisse est fermée. <button class="inline-link" (click)="tab.set('cash')">Ouvrir une session</button> avant d'enregistrer une vente.</div> }
          <div class="pos-layout">
            <section class="panel product-picker">
              <div class="picker-head"><div><h2>Catalogue</h2><p class="muted">Touchez un article pour l'ajouter au panier.</p></div><span class="count-pill">{{ filteredProducts().length }} articles</span></div>
              <input class="search-input" [ngModel]="productSearch()" (ngModelChange)="productSearch.set($event)" placeholder="⌕  Rechercher un produit ou une référence…">
              <div class="product-grid">
                @for (product of filteredProducts(); track product.id) {
                  <button class="product-tile" [disabled]="stockFor(product)<=0" (click)="addToCart(product)">
                    <span class="product-symbol">▦</span><strong>{{ product.name }}</strong><small>{{ product.sku }}</small><b>{{ product.sellingPrice | number:'1.2-2' }}</b><em>{{ stockFor(product) }} {{ product.unit }} disponibles</em>
                  </button>
                } @empty { <p class="empty">Aucun produit trouvé. Vérifiez le catalogue ou les identifiants.</p> }
              </div>
            </section>
            <section class="panel cart-panel">
              <div class="cart-heading"><div><h2>Panier</h2><p class="muted">{{ cart().length }} ligne(s)</p></div><button class="text-button" [disabled]="cart().length===0" (click)="clearCart()">Vider</button></div>
              <div class="cart-lines">
                @for (line of cart(); track line.product.id) {
                  <div class="cart-line"><div class="line-info"><strong>{{ line.product.name }}</strong><small>{{ line.product.sellingPrice | number:'1.2-2' }} / {{ line.product.unit }}</small></div><div class="quantity-control"><button (click)="changeQuantity(line.product.id,-1)">−</button><span>{{ line.quantity }}</span><button (click)="changeQuantity(line.product.id,1)">+</button></div><strong class="line-total">{{ line.product.sellingPrice * line.quantity | number:'1.2-2' }}</strong><button class="remove-line" aria-label="Retirer" (click)="removeFromCart(line.product.id)">×</button></div>
                } @empty { <div class="cart-empty"><span>▱</span><strong>Votre panier est vide</strong><small>Ajoutez des produits depuis le catalogue.</small></div> }
              </div>
              <div class="cart-summary"><div><span>Sous-total</span><strong>{{ cartTotal() | number:'1.2-2' }}</strong></div><div class="grand-total"><span>Total à payer</span><strong>{{ cartTotal() | number:'1.2-2' }}</strong></div>
                <label class="payment-label">Mode de paiement<select [(ngModel)]="paymentMethod"><option value="CASH">Espèces</option><option value="MOBILE_MONEY">Mobile Money</option><option value="CARD">Carte bancaire</option><option value="BANK_TRANSFER">Virement bancaire</option></select></label>
                @if (paymentMethod==='CASH') { <label class="payment-label">Montant reçu<input type="number" min="0" [(ngModel)]="cashReceived" placeholder="Montant remis par le client"></label><div class="change-row"><span>Monnaie à rendre</span><strong>{{ changeDue() | number:'1.2-2' }}</strong></div> }
                <button class="checkout-button" [disabled]="!activeSession() || cart().length===0 || (paymentMethod==='CASH' && cashReceived<cartTotal())" (click)="submitCart()">Valider et encaisser</button>
                <small class="fiscal-note">Ticket commercial provisoire — non normalisé DGI.</small>
              </div>
            </section>
          </div>
          <section class="panel content recent-sales"><div class="section-heading"><div><h2>Dernières transactions</h2><p class="muted">Historique des ventes récentes.</p></div></div><div class="table-wrap"><table><thead><tr><th>Ticket</th><th>Date</th><th>Articles</th><th>Total</th></tr></thead><tbody>
            @for (sale of sales().slice(0,8); track sale.id) { <tr><td>{{ sale.receiptNumber }}</td><td>{{ sale.createdAt | date:'short' }}</td><td>{{ sale.items.length }}</td><td class="amount">{{ sale.total | number:'1.2-2' }}</td></tr> }
            @empty { <tr><td colspan="4" class="empty">Aucune transaction.</td></tr> }
          </tbody></table></div></section>
        }

        @if (tab()==='products') {
          <section class="page-heading"><div><span class="eyebrow">INVENTAIRE</span><h1>Produits & stocks</h1><p class="muted">Gérez votre catalogue et suivez les quantités disponibles.</p></div><button class="primary" (click)="showProductForm.set(!showProductForm())">＋ Nouveau produit</button></section>
          <section class="panel content">
            @if (showProductForm()) { <div class="form-grid"><label>Référence<input [(ngModel)]="newSku"></label><label>Nom du produit<input [(ngModel)]="newName"></label><label>Prix d'achat<input type="number" min="0" [(ngModel)]="newPurchase"></label><label>Prix de vente<input type="number" min="0" [(ngModel)]="newSelling"></label><label>Stock initial<input type="number" min="0" [(ngModel)]="newQuantity"></label><button class="primary" (click)="addProduct()">Enregistrer le produit</button></div> }
            <div class="section-heading"><div><h2>Catalogue produits</h2><p class="muted">{{ products().length }} produit(s) enregistré(s).</p></div><input class="compact-search" [ngModel]="productSearch()" (ngModelChange)="productSearch.set($event)" placeholder="Rechercher…"></div>
            <div class="table-wrap"><table><thead><tr><th>Référence</th><th>Produit</th><th>Prix d'achat</th><th>Prix de vente</th><th>Stock</th><th>État</th></tr></thead><tbody>
              @for (product of filteredProducts(); track product.id) { <tr><td>{{ product.sku }}</td><td><strong>{{ product.name }}</strong></td><td>{{ product.purchasePrice | number:'1.2-2' }}</td><td>{{ product.sellingPrice | number:'1.2-2' }}</td><td>{{ stockFor(product) }} {{ product.unit }}</td><td><span class="stock-state" [class.low]="stockFor(product)<=5">{{ stockFor(product)<=5 ? 'Stock faible' : 'Disponible' }}</span></td></tr> }
              @empty { <tr><td colspan="6" class="empty">Aucun produit trouvé.</td></tr> }
            </tbody></table></div>
            <h3>Ajustement de stock</h3><div class="form-grid"><label>Produit<select [(ngModel)]="stockProductId"><option value="">Sélectionner</option>@for (p of products(); track p.id) { <option [value]="p.id">{{ p.name }}</option> }</select></label><label>Variation (+ entrée / − sortie)<input type="number" step="0.01" [(ngModel)]="stockDelta"></label><label>Motif<input [(ngModel)]="stockReason" placeholder="Réception, casse, correction…"></label><button (click)="adjustStock()">Enregistrer le mouvement</button></div>
            <h3>Derniers mouvements de stock</h3><div class="table-wrap"><table><thead><tr><th>Date</th><th>Produit</th><th>Type</th><th>Quantité</th><th>Motif</th></tr></thead><tbody>
              @for (movement of movements(); track movement.id) { <tr><td>{{ movement.occurredAt | date:'short' }}</td><td>{{ movement.product?.name ?? '—' }}</td><td>{{ movement.type }}</td><td>{{ movement.quantity }}</td><td>{{ movement.reason ?? '—' }}</td></tr> }
              @empty { <tr><td colspan="5" class="empty">Aucun mouvement de stock.</td></tr> }
            </tbody></table></div>
          </section>
        }

        @if (tab()==='cash') {
          <section class="page-heading"><div><span class="eyebrow">TRÉSORERIE</span><h1>Sessions de caisse</h1><p class="muted">Ouvrez votre caisse au début de la journée et clôturez-la après comptage.</p></div><span class="session-pill" [class.closed]="!activeSession()">{{ activeSession() ? '● Session ouverte' : '○ Session fermée' }}</span></section>
          <section class="panel content">
            @if (!activeSession()) { <div class="cash-action"><div><h2>Ouvrir une session</h2><p class="muted">Saisissez le fond de caisse disponible au démarrage.</p></div><div class="cash-open-form"><label>Fond de caisse initial<input type="number" min="0" [(ngModel)]="openingAmount"></label><button class="primary" (click)="openCash()">Ouvrir la caisse</button></div></div> }
            @else { <div class="active-cash"><div><span class="eyebrow">SESSION EN COURS</span><h2>Caisse ouverte</h2><p class="muted">Depuis le {{ activeSession()!.openedAt | date:'short' }} · Fond initial : {{ activeSession()!.openingAmount | number:'1.2-2' }}</p></div><div class="cash-close-form"><label>Espèces comptées à la clôture<input type="number" min="0" [(ngModel)]="countedAmount"></label><button class="danger" (click)="closeCash()">Clôturer la caisse</button></div></div> }
            <h2 class="history-title">Historique des sessions</h2>
            @for (session of sessions(); track session.id) { <div class="session-row"><span>{{ session.openedAt | date:'short' }}</span><strong>{{ session.status }}</strong><span>Fond : {{ session.openingAmount | number:'1.2-2' }}</span></div> }
            @if (sessions().length===0) { <p class="empty">Aucune session enregistrée.</p> }
          </section>
        }
        <footer>UMOJA GESTION · Une solution UMOJA TECH</footer>
      </main>
    </div>
  </div>
  `,
})
export class AppComponent {
  private readonly api = inject(ApiService);
  organizationId = localStorage.getItem('umoja.organizationId') ?? '';
  siteId = localStorage.getItem('umoja.siteId') ?? '';
  userId = localStorage.getItem('umoja.userId') ?? '';
  products = signal<Product[]>([]);
  movements = signal<StockMovement[]>([]);
  sales = signal<Sale[]>([]);
  sessions = signal<CashSession[]>([]);
  cart = signal<CartLine[]>([]);
  message = signal('');
  isError = signal(false);
  tab = signal<'dashboard'|'products'|'sales'|'cash'>('dashboard');
  setupVisible = signal(true);
  showProductForm = signal(false);
  productSearch = signal('');
  paymentMethod: PaymentMethod = 'CASH';
  cashReceived = 0;
  newSku = ''; newName = ''; newPurchase = 0; newSelling = 0; newQuantity = 0;
  stockProductId = ''; stockDelta = 0; stockReason = '';
  openingAmount = 0; countedAmount = 0;

  activeSession = computed(() => this.sessions().find((s) => s.status === 'OPEN') ?? null);
  filteredProducts = computed(() => {
    const query = this.productSearch().trim().toLocaleLowerCase();
    return this.products().filter((p) => !query || p.name.toLocaleLowerCase().includes(query) || p.sku.toLocaleLowerCase().includes(query));
  });
  cartTotal = computed(() => this.cart().reduce((sum, line) => sum + Number(line.product.sellingPrice) * line.quantity, 0));
  changeDue = computed(() => Math.max(0, this.cashReceived - this.cartTotal()));
  todaySales = computed(() => this.sales().filter((s) => new Date(s.createdAt).toDateString() === new Date().toDateString()));
  todaySalesCount = computed(() => this.todaySales().length);
  todayRevenue = computed(() => this.todaySales().reduce((sum, sale) => sum + Number(sale.total), 0));
  lowStockProducts = computed(() => this.products().filter((p) => this.stockFor(p) <= 5));
  saveContext() {
    localStorage.setItem('umoja.organizationId', this.organizationId);
    localStorage.setItem('umoja.siteId', this.siteId);
    localStorage.setItem('umoja.userId', this.userId);
    this.refresh();
  }
  refresh() {
    if (!this.organizationId || !this.siteId) { this.notice('Renseignez les identifiants temporaires de développement.', true); return; }
    this.api.products(this.siteId).subscribe({ next: (v) => this.products.set(v), error: (e) => this.notice(e.error?.message ?? 'Erreur de chargement des produits.', true) });
    this.api.movements(this.siteId).subscribe({ next: (v) => this.movements.set(v), error: (e) => this.notice(e.error?.message ?? 'Erreur de chargement des mouvements.', true) });
    this.api.sessions(this.siteId).subscribe({ next: (v) => this.sessions.set(v), error: (e) => this.notice(e.error?.message ?? 'Erreur de chargement de la caisse.', true) });
    this.api.sales(this.siteId).subscribe({ next: (v) => this.sales.set(v), error: (e) => this.notice(e.error?.message ?? 'Erreur de chargement des ventes.', true) });
  }
  stockFor(p: Product) { return p.balances?.reduce((sum, b) => sum + Number(b.quantity), 0) ?? 0; }
  addToCart(product: Product) {
    if (this.stockFor(product) <= 0) { this.notice('Stock insuffisant pour cet article.', true); return; }
    this.cart.update((lines) => {
      const existing = lines.find((line) => line.product.id === product.id);
      if (existing) return lines.map((line) => line.product.id === product.id ? { ...line, quantity: Math.min(line.quantity + 1, this.stockFor(product)) } : line);
      return [...lines, { product, quantity: 1 }];
    });
  }
  changeQuantity(productId: string, delta: number) {
    this.cart.update((lines) => lines.map((line) => line.product.id === productId ? { ...line, quantity: Math.min(this.stockFor(line.product), line.quantity + delta) } : line).filter((line) => line.quantity > 0));
  }
  removeFromCart(productId: string) { this.cart.update((lines) => lines.filter((line) => line.product.id !== productId)); }
  clearCart() { this.cart.set([]); this.cashReceived = 0; }
  submitCart() {
    const session = this.activeSession();
    if (!session || this.cart().length === 0) return;
    const total = this.cartTotal();
    const amountPaid = this.paymentMethod === 'CASH' ? this.cashReceived : total;
    this.api.createSale({ siteId: this.siteId, cashSessionId: session.id, paymentMethod: this.paymentMethod, amountPaid, items: this.cart().map((line) => ({ productId: line.product.id, quantity: line.quantity })) })
      .subscribe({ next: (sale) => { this.notice(`Vente enregistrée : ${sale.receiptNumber}`); this.clearCart(); this.refresh(); }, error: (e) => this.notice(e.error?.message ?? 'Vente impossible.', true) });
  }
  addProduct() {
    if (!this.newSku.trim() || !this.newName.trim()) { this.notice('La référence et le nom du produit sont obligatoires.', true); return; }
    this.api.createProduct({ siteId: this.siteId, sku: this.newSku, name: this.newName, purchasePrice: this.newPurchase, sellingPrice: this.newSelling, openingQuantity: this.newQuantity })
      .subscribe({ next: () => { this.notice('Produit créé.'); this.showProductForm.set(false); this.newSku=''; this.newName=''; this.newPurchase=0; this.newSelling=0; this.newQuantity=0; this.refresh(); }, error: (e) => this.notice(e.error?.message ?? 'Création impossible.', true) });
  }
  adjustStock() {
    if (!this.stockProductId || !this.stockDelta || !this.stockReason.trim()) return;
    this.api.adjustStock({ siteId: this.siteId, productId: this.stockProductId, quantityDelta: this.stockDelta, reason: this.stockReason })
      .subscribe({ next: () => { this.notice('Mouvement de stock enregistré.'); this.stockDelta=0; this.stockReason=''; this.refresh(); }, error: (e) => this.notice(e.error?.message ?? 'Ajustement impossible.', true) });
  }
  openCash() {
    if (!this.userId) { this.notice('Renseignez l’identifiant utilisateur de test.', true); return; }
    this.api.openCash({ siteId: this.siteId, openingAmount: this.openingAmount, openedById: this.userId })
      .subscribe({ next: () => { this.notice('Session de caisse ouverte.'); this.refresh(); }, error: (e) => this.notice(e.error?.message ?? 'Ouverture impossible.', true) });
  }
  closeCash() {
    if (!this.activeSession() || !this.userId) return;
    this.api.closeCash({ sessionId: this.activeSession()!.id, closedById: this.userId, countedAmount: this.countedAmount })
      .subscribe({ next: (s) => { this.notice(`Caisse clôturée. Écart : ${s.varianceAmount ?? 0}`); this.refresh(); }, error: (e) => this.notice(e.error?.message ?? 'Clôture impossible.', true) });
  }
  private notice(value: string, error = false) { this.message.set(value); this.isError.set(error); }
}
