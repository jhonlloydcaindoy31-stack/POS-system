import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';

interface Product {
  id: number;
  name: string;
  price: number;
  category: string;
  icon: string;
  color: string;
  stock: number;
}

interface CartItem {
  product: Product;
  quantity: number;
}

interface SaleItem {
  productId: number;
  name: string;
  quantity: number;
  price: number;
}

interface Sale {
  id: number;
  date: string;
  items: SaleItem[];
  subtotal: number;
  tax: number;
  total: number;
  paymentMethod: 'Cash' | 'Card';
}

type View = 'pos' | 'products' | 'inventory' | 'reports';
type ReportPeriod = 'day' | 'month' | 'year';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  searchText = '';
  activeCategory = 'All';
  paymentMethod: 'Cash' | 'Card' = 'Cash';
  cashReceived = 0;
  saleComplete = false;
  activeView: View = 'pos';
  reportPeriod: ReportPeriod = 'day';
  taxRate = 12;
  isProductEditorOpen = false;
  editingProductId: number | null = null;

  productForm: Omit<Product, 'id'> = this.emptyProduct();

  readonly categories = ['All', 'Coffee', 'Tea', 'Food', 'Pastry'];
  readonly editableCategories = ['Coffee', 'Tea', 'Food', 'Pastry'];

  products: Product[] = [
    { id: 1, name: 'Iced Americano', price: 110, category: 'Coffee', icon: '☕', color: '#ede0d4', stock: 24 },
    { id: 2, name: 'Caramel Latte', price: 145, category: 'Coffee', icon: '🥤', color: '#f4dfd0', stock: 18 },
    { id: 3, name: 'Cappuccino', price: 135, category: 'Coffee', icon: '☕', color: '#ead5c3', stock: 16 },
    { id: 4, name: 'Matcha Latte', price: 155, category: 'Tea', icon: '🍵', color: '#dcebd7', stock: 20 },
    { id: 5, name: 'Milk Tea', price: 125, category: 'Tea', icon: '🧋', color: '#ead9ca', stock: 22 },
    { id: 6, name: 'Chicken Sandwich', price: 160, category: 'Food', icon: '🥪', color: '#f6e2bc', stock: 12 },
    { id: 7, name: 'Clubhouse Toast', price: 180, category: 'Food', icon: '🍞', color: '#f1d4b2', stock: 10 },
    { id: 8, name: 'Chocolate Muffin', price: 85, category: 'Pastry', icon: '🧁', color: '#ead5cb', stock: 14 },
    { id: 9, name: 'Butter Croissant', price: 95, category: 'Pastry', icon: '🥐', color: '#f7e5bd', stock: 15 },
    { id: 10, name: 'Cheesecake', price: 175, category: 'Pastry', icon: '🍰', color: '#f3dbe2', stock: 8 },
    { id: 11, name: 'Iced Lemon Tea', price: 105, category: 'Tea', icon: '🍋', color: '#f6edbd', stock: 21 },
    { id: 12, name: 'Bottled Water', price: 35, category: 'Food', icon: '💧', color: '#dcebf5', stock: 30 }
  ];

  cart: CartItem[] = [];
  sales: Sale[] = [];

  constructor() {
    this.loadData();
  }

  get filteredProducts(): Product[] {
    const query = this.searchText.trim().toLowerCase();
    return this.products.filter(product => {
      const matchesCategory = this.activeCategory === 'All' || product.category === this.activeCategory;
      const matchesSearch = !query || product.name.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }

  get itemCount(): number {
    return this.cart.reduce((count, item) => count + item.quantity, 0);
  }

  get subtotal(): number {
    return this.cart.reduce((total, item) => total + item.product.price * item.quantity, 0);
  }

  get tax(): number {
    return this.subtotal * (this.taxRate / 100);
  }

  get total(): number {
    return this.subtotal + this.tax;
  }

  get change(): number {
    return Math.max(0, this.cashReceived - this.total);
  }

  get lowStockCount(): number {
    return this.products.filter(product => product.stock <= 5).length;
  }

  get inventoryValue(): number {
    return this.products.reduce((total, product) => total + product.price * product.stock, 0);
  }

  get totalUnits(): number {
    return this.products.reduce((total, product) => total + product.stock, 0);
  }

  get reportBuckets(): { label: string; value: number }[] {
    const now = new Date();
    const buckets = this.reportPeriod === 'day'
      ? Array.from({ length: 7 }, (_, index) => {
          const date = new Date(now);
          date.setDate(now.getDate() - (6 - index));
          return { key: this.dateKey(date), label: date.toLocaleDateString(undefined, { weekday: 'short' }) };
        })
      : this.reportPeriod === 'month'
        ? Array.from({ length: 12 }, (_, index) => {
            const date = new Date(now.getFullYear(), now.getMonth() - (11 - index), 1);
            return { key: `${date.getFullYear()}-${date.getMonth()}`, label: date.toLocaleDateString(undefined, { month: 'short' }) };
          })
        : Array.from({ length: 5 }, (_, index) => {
            const year = now.getFullYear() - (4 - index);
            return { key: String(year), label: String(year) };
          });

    return buckets.map(bucket => ({
      label: bucket.label,
      value: this.sales
        .filter(sale => this.saleBucketKey(sale.date) === bucket.key)
        .reduce((total, sale) => total + sale.total, 0)
    }));
  }

  get reportTotal(): number {
    return this.reportBuckets.reduce((total, bucket) => total + bucket.value, 0);
  }

  get reportAverage(): number {
    return this.reportBuckets.length ? this.reportTotal / this.reportBuckets.length : 0;
  }

  get reportPeak(): number {
    return this.reportBuckets.reduce((peak, bucket) => Math.max(peak, bucket.value), 0);
  }

  get chartMax(): number {
    return Math.max(1, ...this.reportBuckets.map(bucket => bucket.value));
  }

  get recentSales(): Sale[] {
    return [...this.sales].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
  }

  get todaySales(): number {
    const today = this.dateKey(new Date());
    return this.sales
      .filter(sale => this.saleBucketKey(sale.date) === today)
      .reduce((total, sale) => total + sale.total, 0);
  }

  get todayTransactions(): number {
    const today = this.dateKey(new Date());
    return this.sales.filter(sale => this.saleBucketKey(sale.date) === today).length;
  }

  addToCart(product: Product): void {
    const item = this.cart.find(entry => entry.product.id === product.id);
    if (item) {
      if (item.quantity >= product.stock) return;
      item.quantity++;
    } else if (product.stock > 0) {
      this.cart.push({ product, quantity: 1 });
    }
    this.saleComplete = false;
  }

  changeQuantity(productId: number, amount: number): void {
    const item = this.cart.find(entry => entry.product.id === productId);
    if (!item) return;
    item.quantity += amount;
    if (item.quantity >= item.product.stock) item.quantity = item.product.stock;
    if (item.quantity <= 0) this.cart = this.cart.filter(entry => entry.product.id !== productId);
  }

  clearCart(): void {
    this.cart = [];
    this.cashReceived = 0;
    this.saleComplete = false;
  }

  setPaymentMethod(method: 'Cash' | 'Card'): void {
    this.paymentMethod = method;
    this.cashReceived = method === 'Card' ? this.total : 0;
  }

  completeSale(): void {
    if (!this.cart.length || (this.paymentMethod === 'Cash' && this.cashReceived < this.total)) return;

    const sale: Sale = {
      id: Date.now(),
      date: new Date().toISOString(),
      items: this.cart.map(item => ({
        productId: item.product.id,
        name: item.product.name,
        quantity: item.quantity,
        price: item.product.price
      })),
      subtotal: this.subtotal,
      tax: this.tax,
      total: this.total,
      paymentMethod: this.paymentMethod
    };

    this.sales.unshift(sale);
    this.cart.forEach(item => {
      const product = this.products.find(entry => entry.id === item.product.id);
      if (product) product.stock -= item.quantity;
    });
    this.persistData();
    this.saleComplete = true;
  }

  startNewSale(): void {
    this.clearCart();
  }

  openProductEditor(product?: Product): void {
    this.editingProductId = product?.id ?? null;
    this.productForm = product
      ? { ...product }
      : { name: '', price: 0, category: 'Coffee', icon: '☕', color: '#ede0d4', stock: 0 };
    this.isProductEditorOpen = true;
  }

  closeProductEditor(): void {
    this.isProductEditorOpen = false;
  }

  saveProduct(): void {
    if (!this.productForm.name.trim() || this.productForm.price < 0 || this.productForm.stock < 0) return;
    if (this.editingProductId === null) {
      this.products.push({
        ...this.productForm,
        id: Math.max(0, ...this.products.map(product => product.id)) + 1
      });
    } else {
      const product = this.products.find(entry => entry.id === this.editingProductId);
      if (product) Object.assign(product, this.productForm);
    }
    this.persistData();
    this.closeProductEditor();
  }

  deleteProduct(product: Product): void {
    if (!confirm(`Delete ${product.name}?`)) return;
    this.products = this.products.filter(entry => entry.id !== product.id);
    this.persistData();
  }

  saveTaxRate(): void {
    if (this.taxRate < 0) this.taxRate = 0;
    if (this.taxRate > 100) this.taxRate = 100;
    this.persistData();
  }

  adjustStock(product: Product, amount: number): void {
    product.stock = Math.max(0, product.stock + amount);
    this.persistData();
  }

  setReportPeriod(period: ReportPeriod): void {
    this.reportPeriod = period;
  }

  setView(view: View): void {
    this.activeView = view;
  }

  formatSaleDate(date: string): string {
    return new Date(date).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    });
  }

  private emptyProduct(): Omit<Product, 'id'> {
    return { name: '', price: 0, category: 'Coffee', icon: '☕', color: '#ede0d4', stock: 0 };
  }

  private dateKey(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private saleBucketKey(dateString: string): string {
    const date = new Date(dateString);
    if (this.reportPeriod === 'day') return this.dateKey(date);
    if (this.reportPeriod === 'month') return `${date.getFullYear()}-${date.getMonth()}`;
    return String(date.getFullYear());
  }

  private persistData(): void {
    try {
      localStorage.setItem('pos-products', JSON.stringify(this.products));
      localStorage.setItem('pos-sales', JSON.stringify(this.sales));
      localStorage.setItem('pos-tax-rate', String(this.taxRate));
    } catch {
      // Storage can be unavailable in private or restricted browser contexts.
    }
  }

  private loadData(): void {
    try {
      const products = localStorage.getItem('pos-products');
      const sales = localStorage.getItem('pos-sales');
      const taxRate = localStorage.getItem('pos-tax-rate');
      if (products) this.products = JSON.parse(products);
      if (sales) this.sales = JSON.parse(sales);
      if (taxRate) this.taxRate = Number(taxRate);
    } catch {
      // Keep the built-in data if stored data is invalid.
    }
  }
}
