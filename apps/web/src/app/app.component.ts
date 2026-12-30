import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService, CashSession, Product, Sale, StockMovement } from './api.service';

@Component({
  selector: 'umoja-root',
  standalone: true,
  imports: [CommonModule, FormsModule, CurrencyPipe, DatePipe],
  template: `
  <div class="shell">
    @if (!authenticated()) {
      <main class="auth-page">
        <section class="panel content" style="max-width:440px;margin:10vh auto">
          <p class="eyebrow">UMOJA GESTION</p>
          <h1>{{ registerMode() ? 'Créer votre espace' : 'Connexion sécurisée' }}</h1>
          <p class="muted">{{ registerMode() ? 'Créez votre compte et votre première organisation.' : 'Connectez-vous avec votre compte pour accéder à votre organisation.' }}</p>
          <form (ngSubmit)="submitAuthentication()">
            <div class="form-grid">
              @if (registerMode()) {
                <label>Nom complet<input name="displayName" [(ngModel)]="displayName" required minlength="2"></label>
                <label>Nom de l'organisation<input name="organizationName" [(ngModel)]="organizationName" required minlength="2"></label>
                <label>Identifiant de l'organisation<input name="organizationSlug" [(ngModel)]="organizationSlug" required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" placeholder="exemple-ma-boutique"></label>
              }
              <label>Adresse e-mail<input type="email" name="email" [(ngModel)]="email" required autocomplete="username"></label>
              <label>Mot de passe<input type="password" name="password" [(ngModel)]="password" required [minlength]="registerMode() ? 12 : 1" autocomplete="current-password"></label>
              <button type="submit" [disabled]="loggingIn()">{{ loggingIn() ? 'Veuillez patienter…' : (registerMode() ? 'Créer mon compte' : 'Se connecter') }}</button>
              <button type="button" class="secondary" (click)="registerMode.set(!registerMode())">{{ registerMode() ? 'J’ai déjà un compte' : 'Créer un compte' }}</button>
            </div>
          </form>
          @if (message()) { <div class="notice" [class.error]="isError()">{{ message() }}</div> }
        </section>
      </main>
    } @else {
    <header class="topbar">
      <div class="brand"><span class="mark">U</span><div><strong>UMOJA GESTION</strong><small>La gestion, même hors ligne.</small></div></div>
      <span class="environment">ESPACE DE GESTION · VERSION INITIALE</span>
    </header>

    <main>
      <section class="welcome">
        <div><p class="eyebrow">TABLEAU DE BORD</p><h1>Bonjour, bienvenue 👋</h1><p class="muted">Gérez vos produits, vos stocks, vos ventes et votre caisse depuis un seul espace.</p></div>
        <button class="secondary" (click)="refresh()">Actualiser les données</button>
      </section>

      <section class="setup panel">
        <div><h2>Organisation active</h2><p class="muted">Votre compte est authentifié. Les droits sont vérifiés par l'API.</p></div>
        <div class="setup-grid">
          <label>Organisation
            <select [(ngModel)]="organizationId" (ngModelChange)="changeOrganization($event)">
              @for (org of organizations(); track org.id) { <option [value]="org.id">{{ org.name }} · {{ org.role }}</option> }
            </select>
          </label>
          <label>ID établissement<input [(ngModel)]="siteId" placeholder="UUID de l'établissement"></label>
          <button (click)="saveContext()">Enregistrer l'établissement</button>
          <button class="secondary" (click)="logout()">Déconnexion</button>
        </div>
      </section>

      @if (message()) { <div class="notice" [class.error]="isError()">{{ message() }}</div> }

      <section class="stats">
        <article class="stat panel"><span>Produits actifs</span><strong>{{ products().length }}</strong><small>Catalogue de l'établissement</small></article>
        <article class="stat panel"><span>Ventes récentes</span><strong>{{ sales().length }}</strong><small>100 dernières opérations maximum</small></article>
        <article class="stat panel"><span>Session de caisse</span><strong>{{ activeSession() ? 'Ouverte' : 'Fermée' }}</strong><small>{{ activeSession() ? 'Prête à enregistrer les ventes' : 'Ouvrez une session pour vendre' }}</small></article>
      </section>

      <nav class="tabs">
        <button [class.active]="tab()==='products'" (click)="tab.set('products')">Produits & stocks</button>
        <button [class.active]="tab()==='sales'" (click)="tab.set('sales')">Ventes</button>
        <button [class.active]="tab()==='cash'" (click)="tab.set('cash')">Caisse</button>
      </nav>

      @if (tab()==='products') {
        <section class="panel content">
          <div class="section-heading"><div><h2>Catalogue produits</h2><p class="muted">Produits et quantités disponibles.</p></div><button (click)="showProductForm.set(!showProductForm())">＋ Nouveau produit</button></div>
          @if (showProductForm()) {
            <div class="form-grid">
              <label>Référence<input [(ngModel)]="newSku"></label><label>Nom du produit<input [(ngModel)]="newName"></label>
              <label>Prix d'achat<input type="number" min="0" [(ngModel)]="newPurchase"></label><label>Prix de vente<input type="number" min="0" [(ngModel)]="newSelling"></label>
              <label>Stock initial<input type="number" min="0" [(ngModel)]="newQuantity"></label>
              <button (click)="addProduct()">Enregistrer le produit</button>
            </div>
          }
          <div class="table-wrap"><table><thead><tr><th>Référence</th><th>Produit</th><th>Prix de vente</th><th>Stock</th></tr></thead><tbody>
            @for (product of products(); track product.id) {
              <tr><td>{{ product.sku }}</td><td>{{ product.name }}</td><td>{{ product.sellingPrice | number:'1.2-2' }}</td><td>{{ stockFor(product) }}</td></tr>
            } @empty { <tr><td colspan="4" class="empty">Aucun produit chargé. Vérifiez les identifiants et l'API.</td></tr> }
          </tbody></table></div>
          <h3>Ajustement de stock</h3>
          <div class="form-grid">
            <label>Produit<select [(ngModel)]="stockProductId"><option value="">Sélectionner</option>@for (p of products(); track p.id) { <option [value]="p.id">{{ p.name }}</option> }</select></label>
            <label>Variation (+ entrée / − sortie)<input type="number" step="0.01" [(ngModel)]="stockDelta"></label>
            <label>Motif<input [(ngModel)]="stockReason" placeholder="Réception, casse, correction…"></label>
            <button (click)="adjustStock()">Enregistrer le mouvement</button>
          </div>
          <h3>Derniers mouvements de stock</h3>
          <div class="table-wrap"><table><thead><tr><th>Date</th><th>Produit</th><th>Type</th><th>Quantité</th><th>Motif</th></tr></thead><tbody>
            @for (movement of movements(); track movement.id) { <tr><td>{{ movement.occurredAt | date:'short' }}</td><td>{{ movement.product?.name ?? '—' }}</td><td>{{ movement.type }}</td><td>{{ movement.quantity }}</td><td>{{ movement.reason ?? '—' }}</td></tr> }
            @empty { <tr><td colspan="5" class="empty">Aucun mouvement de stock.</td></tr> }
          </tbody></table></div>
        </section>
      }

      @if (tab()==='sales') {
        <section class="panel content">
          <div class="section-heading"><div><h2>Nouvelle vente</h2><p class="muted">Choisissez un produit, indiquez la quantité et validez le paiement.</p></div></div>
          <div class="form-grid">
            <label>Produit<select [(ngModel)]="saleProductId"><option value="">Sélectionner</option>@for (p of products(); track p.id) { <option [value]="p.id">{{ p.name }} · {{ p.sellingPrice }}</option> }</select></label>
            <label>Quantité<input type="number" min="0.0001" step="0.01" [(ngModel)]="saleQuantity"></label>
            <label>Montant reçu<input type="number" min="0" [(ngModel)]="amountPaid"></label>
            <button [disabled]="!activeSession()" (click)="submitSale()">Valider la vente</button>
          </div>
          @if (!activeSession()) { <p class="warning">Ouvrez d'abord une session de caisse dans l'onglet Caisse.</p> }
          <h3>Dernières ventes</h3>
          <div class="table-wrap"><table><thead><tr><th>Ticket</th><th>Date</th><th>Total</th></tr></thead><tbody>
            @for (sale of sales(); track sale.id) { <tr><td>{{ sale.receiptNumber }}</td><td>{{ sale.createdAt | date:'short' }}</td><td>{{ sale.total | number:'1.2-2' }}</td></tr> }
            @empty { <tr><td colspan="3" class="empty">Aucune vente pour le moment.</td></tr> }
          </tbody></table></div>
        </section>
      }

      @if (tab()==='cash') {
        <section class="panel content">
          <h2>Gestion de la caisse</h2>
          @if (!activeSession()) {
            <div class="form-grid"><label>Fond de caisse initial<input type="number" min="0" [(ngModel)]="openingAmount"></label><button (click)="openCash()">Ouvrir la caisse</button></div>
          } @else {
            <p class="success">Session ouverte depuis le {{ activeSession()!.openedAt | date:'short' }}.</p>
            <div class="form-grid"><label>Espèces comptées à la clôture<input type="number" min="0" [(ngModel)]="countedAmount"></label><button class="danger" (click)="closeCash()">Clôturer la caisse</button></div>
          }
          <h3>Historique des sessions</h3>
          @for (session of sessions(); track session.id) {
            <div class="session-row"><span>{{ session.openedAt | date:'short' }}</span><strong>{{ session.status }}</strong><span>Fond : {{ session.openingAmount | number:'1.2-2' }}</span></div>
          }
        </section>
      }
      <footer>UMOJA TECH · Former – Innover – Transformer</footer>
    </main>
    }
  </div>
  `,
})
export class AppComponent {
  private readonly api = inject(ApiService);
  organizationId = '';
  siteId = localStorage.getItem('umoja.siteId') ?? '';
  email = '';
  password = '';
  displayName = '';
  organizationName = '';
  organizationSlug = '';
  registerMode = signal(false);
  authenticated = signal(false);
  loggingIn = signal(false);
  organizations = signal<Array<{ id: string; name: string; slug: string; role: string }>>([]);
  products = signal<Product[]>([]);
  movements = signal<StockMovement[]>([]);
  sales = signal<Sale[]>([]);
  sessions = signal<CashSession[]>([]);
  message = signal('');
  isError = signal(false);
  tab = signal<'products'|'sales'|'cash'>('products');
  showProductForm = signal(false);
  newSku = ''; newName = ''; newPurchase = 0; newSelling = 0; newQuantity = 0;
  stockProductId = ''; stockDelta = 0; stockReason = '';
  saleProductId = ''; saleQuantity = 1; amountPaid = 0;
  openingAmount = 0; countedAmount = 0;

  activeSession = computed(() => this.sessions().find((s) => s.status === 'OPEN') ?? null);
  submitAuthentication() {
    if (!this.email.trim() || !this.password) return;
    this.loggingIn.set(true);
    const request = this.registerMode()
      ? this.api.register({ email: this.email.trim(), password: this.password, displayName: this.displayName.trim(), organizationName: this.organizationName.trim(), organizationSlug: this.organizationSlug.trim().toLowerCase() })
      : this.api.login({ email: this.email.trim(), password: this.password });
    request.subscribe({
      next: (result) => {
        const firstOrganization = result.organizations[0];
        if (!firstOrganization) { this.notice('Aucune organisation active associée à ce compte.', true); this.loggingIn.set(false); return; }
        this.organizations.set(result.organizations);
        this.organizationId = firstOrganization.id;
        this.api.setSession(result.accessToken, firstOrganization.id);
        this.authenticated.set(true);
        this.password = '';
        this.loggingIn.set(false);
        this.notice('Connexion réussie.');
        if (this.siteId) this.refresh();
      },
      error: (e) => { this.notice(e.error?.message ?? 'Connexion impossible. Vérifiez vos identifiants.', true); this.loggingIn.set(false); },
    });
  }
  changeOrganization(organizationId: string) {
    this.organizationId = organizationId;
    this.api.setOrganization(organizationId);
    this.products.set([]); this.movements.set([]); this.sales.set([]); this.sessions.set([]);
    if (this.siteId) this.refresh();
  }
  logout() {
    this.api.logout().subscribe({ complete: () => this.finishLogout(), error: () => this.finishLogout() });
  }
  private finishLogout() {
    this.api.clearSession();
    this.authenticated.set(false);
    this.organizations.set([]);
    this.organizationId = '';
    this.password = '';
    this.products.set([]); this.movements.set([]); this.sales.set([]); this.sessions.set([]);
  }
  saveContext() {
    localStorage.setItem('umoja.siteId', this.siteId);
    this.refresh();
  }
  refresh() {
    if (!this.organizationId || !this.siteId) { this.notice('Renseignez les identifiants de développement.', true); return; }
    this.api.products(this.siteId).subscribe({ next: (v) => this.products.set(v), error: (e) => this.notice(e.error?.message ?? 'Erreur de chargement des produits.', true) });
    this.api.movements(this.siteId).subscribe({ next: (v) => this.movements.set(v), error: (e) => this.notice(e.error?.message ?? 'Erreur de chargement des mouvements.', true) });
    this.api.sessions(this.siteId).subscribe({ next: (v) => this.sessions.set(v), error: (e) => this.notice(e.error?.message ?? 'Erreur de chargement de la caisse.', true) });
    this.api.sales(this.siteId).subscribe({ next: (v) => this.sales.set(v), error: (e) => this.notice(e.error?.message ?? 'Erreur de chargement des ventes.', true) });
  }
  stockFor(p: Product) { return p.balances?.reduce((sum, b) => sum + Number(b.quantity), 0) ?? 0; }
  addProduct() {
    this.api.createProduct({ siteId: this.siteId, sku: this.newSku, name: this.newName, purchasePrice: this.newPurchase, sellingPrice: this.newSelling, openingQuantity: this.newQuantity })
      .subscribe({ next: () => { this.notice('Produit créé.'); this.showProductForm.set(false); this.newSku=''; this.newName=''; this.refresh(); }, error: (e) => this.notice(e.error?.message ?? 'Création impossible.', true) });
  }
  adjustStock() {
    if (!this.stockProductId || !this.stockDelta || !this.stockReason.trim()) return;
    this.api.adjustStock({ siteId: this.siteId, productId: this.stockProductId, quantityDelta: this.stockDelta, reason: this.stockReason })
      .subscribe({ next: () => { this.notice('Mouvement de stock enregistré.'); this.stockDelta=0; this.stockReason=''; this.refresh(); }, error: (e) => this.notice(e.error?.message ?? 'Ajustement impossible.', true) });
  }
  openCash() {
    this.api.openCash({ siteId: this.siteId, openingAmount: this.openingAmount })
      .subscribe({ next: () => { this.notice('Session de caisse ouverte.'); this.refresh(); }, error: (e) => this.notice(e.error?.message ?? 'Ouverture impossible.', true) });
  }
  submitSale() {
    if (!this.activeSession() || !this.saleProductId) return;
    this.api.createSale({ siteId: this.siteId, cashSessionId: this.activeSession()!.id, paymentMethod: 'CASH', amountPaid: this.amountPaid, items: [{ productId: this.saleProductId, quantity: this.saleQuantity }] })
      .subscribe({ next: (sale) => { this.notice(`Vente enregistrée : ${sale.receiptNumber}`); this.saleQuantity=1; this.amountPaid=0; this.refresh(); }, error: (e) => this.notice(e.error?.message ?? 'Vente impossible.', true) });
  }
  closeCash() {
    if (!this.activeSession()) return;
    this.api.closeCash({ sessionId: this.activeSession()!.id, countedAmount: this.countedAmount })
      .subscribe({ next: (s) => { this.notice(`Caisse clôturée. Écart : ${s.varianceAmount ?? 0}`); this.refresh(); }, error: (e) => this.notice(e.error?.message ?? 'Clôture impossible.', true) });
  }
  private notice(value: string, error = false) { this.message.set(value); this.isError.set(error); }
}
