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

  readonly categories = ['All', 'Coffee', 'Tea', 'Food', 'Pastry'];

  readonly products: Product[] = [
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
    return this.subtotal * 0.12;
  }

  get total(): number {
    return this.subtotal + this.tax;
  }

  get change(): number {
    return Math.max(0, this.cashReceived - this.total);
  }

  addToCart(product: Product): void {
    const item = this.cart.find(entry => entry.product.id === product.id);
    if (item) {
      item.quantity++;
    } else {
      this.cart.push({ product, quantity: 1 });
    }
    this.saleComplete = false;
  }

  changeQuantity(productId: number, amount: number): void {
    const item = this.cart.find(entry => entry.product.id === productId);
    if (!item) return;
    item.quantity += amount;
    if (item.quantity <= 0) {
      this.cart = this.cart.filter(entry => entry.product.id !== productId);
    }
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
    this.saleComplete = true;
  }

  startNewSale(): void {
    this.clearCart();
  }
}
