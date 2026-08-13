import React, { useState, useEffect } from 'react';
import Sidebar from './components/layout/Sidebar';
import Topbar from './components/layout/Topbar';

// Data Sources
import { products as initialProducts } from './data/products';
import { sellers as initialSellers } from './data/sellers';
import { customers as initialCustomers } from './data/customers';
import { orders as initialOrders } from './data/orders';
import { inventory as initialInventory, warehouses } from './data/inventory';
import { returns as initialReturns } from './data/returns';
import { payments } from './data/payments';
import { promotions as initialPromotions } from './data/promotions';
import { dailyGMV, funnelData, orderDistribution } from './data/analytics';
import { notifications as initialNotifications } from './data/notifications';

// Pages
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Orders from './pages/Orders';
import Customers from './pages/Customers';
import Sellers from './pages/Sellers';
import Inventory from './pages/Inventory';
import Returns from './pages/Returns';
import Payments from './pages/Payments';
import Promotions from './pages/Promotions';
import Analytics from './pages/Analytics';
import Categories from './pages/Categories';
import SettingsView from './pages/SettingsView';
import NotificationsView from './pages/NotificationsView';

// Reusable components
import Modal from './components/common/Modal';

export default function App() {
  const [currentTab, setTab] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Local State representing the Mock Backend
  const [products, setProducts] = useState(initialProducts);
  const [sellers, setSellers] = useState(initialSellers);
  const [customers, setCustomers] = useState(initialCustomers);
  const [orders, setOrders] = useState(initialOrders);
  const [inventory, setInventory] = useState(initialInventory);
  const [returns, setReturns] = useState(initialReturns);
  const [promotions, setPromotions] = useState(initialPromotions);
  const [notifications, setNotifications] = useState(initialNotifications);

  // Dashboard filter
  const [dateRange, setDateRange] = useState('Today');
  const [activeMetricTab, setActiveMetricTab] = useState('gmv');

  // Search Results State
  const [searchResults, setSearchResults] = useState(null);

  // Initialize Theme from localStorage
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark') {
      setDarkMode(true);
      document.documentElement.classList.add('dark');
    } else {
      setDarkMode(false);
      document.documentElement.classList.remove('dark');
    }
  }, []);

  const toggleDarkMode = () => {
    if (darkMode) {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
      setDarkMode(false);
    } else {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
      setDarkMode(true);
    }
  };

  // Global search implementation
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults(null);
      return;
    }
    const q = searchQuery.toLowerCase().trim();

    const matchedProducts = products.filter(p => p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q));
    const matchedOrders = orders.filter(o => o.id.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q) || o.items.some(item => item.productName.toLowerCase().includes(q)));
    const matchedSellers = sellers.filter(s => s.name.toLowerCase().includes(q) || s.businessName.toLowerCase().includes(q) || s.id.toLowerCase().includes(q));
    const matchedCustomers = customers.filter(c => c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.phone.includes(q));

    setSearchResults({
      products: matchedProducts,
      orders: matchedOrders,
      sellers: matchedSellers,
      customers: matchedCustomers
    });
  }, [searchQuery, products, orders, sellers, customers]);

  // Handler functions for mock actions
  const handleSaveProduct = (product) => {
    // Add/Update logic
    setProducts(prev => {
      const exists = prev.some(p => p.id === product.id);
      if (exists) {
        return prev.map(p => p.id === product.id ? product : p);
      }
      return [product, ...prev];
    });

    // Mirror to inventory list
    setInventory(prev => {
      const exists = prev.some(i => i.productId === product.id);
      if (exists) {
        return prev.map(i => i.productId === product.id ? { ...i, productName: product.name, available: product.stock } : i);
      }
      return [{
        sku: product.sku,
        productId: product.id,
        productName: product.name,
        sellerId: product.sellerId,
        sellerName: product.sellerName,
        warehouse: "Hyderabad",
        available: product.stock,
        reserved: 0,
        reorderLevel: product.lowStockThreshold,
        status: product.stock === 0 ? "Out of Stock" : (product.stock <= product.lowStockThreshold ? "Low Stock" : "Healthy")
      }, ...prev];
    });

    // Create system notification
    const newNotif = {
      id: `n-${Date.now()}`,
      message: `Product ${product.name} listing created/modified successfully.`,
      time: "Just now",
      type: "info",
      unread: true
    };
    setNotifications(prev => [newNotif, ...prev]);
  };

  const handleBlockProduct = (product) => {
    setProducts(prev => prev.map(p => p.id === product.id ? { ...p, status: p.status === 'Blocked' ? 'Active' : 'Blocked' } : p));
  };

  const handleUpdateProductStock = (product) => {
    const newAmt = prompt("Enter new stock level:", product.stock);
    if (newAmt === null) return;
    const stockVal = Number(newAmt);
    if (isNaN(stockVal)) return;

    setProducts(prev => prev.map(p => p.id === product.id ? { ...p, stock: stockVal, status: stockVal === 0 ? 'Out of Stock' : p.status } : p));
    setInventory(prev => prev.map(i => i.productId === product.id ? {
      ...i,
      available: stockVal,
      status: stockVal === 0 ? "Out of Stock" : (stockVal <= i.reorderLevel ? "Low Stock" : "Healthy")
    } : i));
  };

  const handleDeleteProduct = (product) => {
    if (!confirm("Are you sure you want to delete this listing?")) return;
    setProducts(prev => prev.filter(p => p.id !== product.id));
    setInventory(prev => prev.filter(i => i.productId !== product.id));
  };

  // Order actions
  const handleCancelOrder = (orderId) => {
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'Cancelled' } : o));
    const newNotif = {
      id: `n-${Date.now()}`,
      message: `Order ${orderId} was cancelled by Administrator.`,
      time: "Just now",
      type: "danger",
      unread: true
    };
    setNotifications(prev => [newNotif, ...prev]);
  };

  // Seller Actions
  const handleUpdateSellerStatus = (sellerId, newStatus) => {
    setSellers(prev => prev.map(s => s.id === sellerId ? { ...s, status: newStatus } : s));
  };

  // Inventory actions
  const handleRestock = (sku) => {
    const input = prompt("Enter amount to add to inventory:", "50");
    if (input === null) return;
    const amountVal = Number(input);
    if (isNaN(amountVal)) return;

    setInventory(prev => prev.map(i => {
      if (i.sku === sku) {
        const total = i.available + amountVal;
        return {
          ...i,
          available: total,
          status: total > i.reorderLevel ? "Healthy" : "Low Stock"
        };
      }
      return i;
    }));
  };

  const handleRestockAll = (warehouseId) => {
    setInventory(prev => prev.map(i => {
      if (i.warehouse === warehouseId && i.available <= i.reorderLevel) {
        const restockVal = i.reorderLevel * 2 + 10;
        return {
          ...i,
          available: restockVal,
          status: "Healthy"
        };
      }
      return i;
    }));
  };

  // Return actions
  const handleApproveReturn = (returnId) => {
    setReturns(prev => prev.map(r => r.id === returnId ? {
      ...r,
      status: 'Approved',
      timeline: [...r.timeline, { status: "Approved", date: "Just now", description: "Return approved by administrator." }]
    } : r));
  };

  const handleRejectReturn = (returnId) => {
    setReturns(prev => prev.map(r => r.id === returnId ? {
      ...r,
      status: 'Rejected',
      timeline: [...r.timeline, { status: "Rejected", date: "Just now", description: "Return request rejected." }]
    } : r));
  };

  const handleInitiateRefund = (returnId) => {
    setReturns(prev => prev.map(r => r.id === returnId ? {
      ...r,
      status: 'Refunded',
      timeline: [...r.timeline, { status: "Refunded", date: "Just now", description: "Settlement processing completed." }]
    } : r));
  };

  // Promotion actions
  const handleCreatePromotion = (newPromo) => {
    setPromotions(prev => [newPromo, ...prev]);
  };

  // Notifications Mark all read
  const handleMarkAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, unread: false })));
  };

  const exportReport = () => {
    alert("Exporting performance logs in CSV/XLS format...");
  };

  const handleStatusFilterClick = (statusName) => {
    setTab('orders');
  };

  // Main navigation selector
  const renderActivePage = () => {
    // If global search has queries, override layout with search layout page
    if (searchResults) {
      return (
        <div className="space-y-6">
          <PageHeader title="Search Results" subtitle={`Found results for: "${searchQuery}"`} />
          
          <div className="space-y-6">
            {searchResults.products.length > 0 && (
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                <h3 className="text-sm font-bold text-slate-800 dark:text-white">Matching Products ({searchResults.products.length})</h3>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {searchResults.products.map(p => (
                    <div key={p.id} className="py-2 cursor-pointer hover:text-indigo-500" onClick={() => { setTab('products'); setSearchQuery(''); }}>
                      <span className="font-semibold text-sm">{p.name}</span> <span className="text-xs text-slate-400">({p.sku})</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {searchResults.orders.length > 0 && (
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                <h3 className="text-sm font-bold text-slate-800 dark:text-white">Matching Orders ({searchResults.orders.length})</h3>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {searchResults.orders.map(o => (
                    <div key={o.id} className="py-2 cursor-pointer hover:text-indigo-500" onClick={() => { setTab('orders'); setSearchQuery(''); }}>
                      <span className="font-semibold text-sm">Order {o.id}</span> <span className="text-xs text-slate-400">({o.customerName})</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {searchResults.sellers.length > 0 && (
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                <h3 className="text-sm font-bold text-slate-800 dark:text-white">Matching Merchants ({searchResults.sellers.length})</h3>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {searchResults.sellers.map(s => (
                    <div key={s.id} className="py-2 cursor-pointer hover:text-indigo-500" onClick={() => { setTab('sellers'); setSearchQuery(''); }}>
                      <span className="font-semibold text-sm">{s.name}</span> <span className="text-xs text-slate-400">({s.city})</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {searchResults.customers.length > 0 && (
              <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                <h3 className="text-sm font-bold text-slate-800 dark:text-white">Matching Customers ({searchResults.customers.length})</h3>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {searchResults.customers.map(c => (
                    <div key={c.id} className="py-2 cursor-pointer hover:text-indigo-500" onClick={() => { setTab('customers'); setSearchQuery(''); }}>
                      <span className="font-semibold text-sm">{c.name}</span> <span className="text-xs text-slate-400">({c.email})</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {searchResults.products.length === 0 && searchResults.orders.length === 0 && searchResults.sellers.length === 0 && searchResults.customers.length === 0 && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-sm text-slate-450">
                No matching catalog records found.
              </div>
            )}
          </div>
        </div>
      );
    }

    switch (currentTab) {
      case 'dashboard':
        return (
          <Dashboard 
            activeMetricTab={activeMetricTab}
            setActiveMetricTab={setActiveMetricTab}
            dailyGMV={dailyGMV}
            funnelData={funnelData}
            orderDistribution={orderDistribution}
            orders={orders}
            onViewOrder={(order) => {
              setTab('orders');
              // Give subcomponent short timer delay to trigger state update
            }}
            onStatusClick={handleStatusFilterClick}
            dateRange={dateRange}
            setDateRange={setDateRange}
            exportReport={exportReport}
          />
        );
      case 'products':
        return (
          <Products 
            products={products}
            sellers={sellers}
            onSaveProduct={handleSaveProduct}
            onBlockProduct={handleBlockProduct}
            onUpdateStock={handleUpdateProductStock}
            onDeleteProduct={handleDeleteProduct}
          />
        );
      case 'orders':
        return (
          <Orders 
            orders={orders}
            onCancelOrder={handleCancelOrder}
          />
        );
      case 'customers':
        return (
          <Customers 
            customers={customers}
            orders={orders}
          />
        );
      case 'sellers':
        return (
          <Sellers 
            sellers={sellers}
            products={products}
            orders={orders}
            onUpdateStatus={handleUpdateSellerStatus}
          />
        );
      case 'inventory':
        return (
          <Inventory 
            inventory={inventory}
            warehouses={warehouses}
            onRestock={handleRestock}
            onRestockAll={handleRestockAll}
          />
        );
      case 'returns':
        return (
          <Returns 
            returns={returns}
            onApproveReturn={handleApproveReturn}
            onRejectReturn={handleRejectReturn}
            onInitiateRefund={handleInitiateRefund}
          />
        );
      case 'payments':
        return (
          <Payments 
            payments={payments}
          />
        );
      case 'promotions':
        return (
          <Promotions 
            promotions={promotions}
            onCreatePromotion={handleCreatePromotion}
          />
        );
      case 'analytics':
        return (
          <Analytics />
        );
      case 'categories':
        return (
          <Categories />
        );
      case 'settings':
        return (
          <SettingsView />
        );
      case 'notifications':
        return (
          <NotificationsView 
            notifications={notifications}
            onMarkAllRead={handleMarkAllRead}
          />
        );
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-200 transition-colors">
      {/* Sidebar Navigation */}
      <Sidebar 
        currentTab={currentTab} 
        setTab={setTab} 
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
      />

      {/* Main Container */}
      <div 
        className={`min-h-screen flex flex-col transition-all duration-300 ${
          sidebarCollapsed ? 'pl-16' : 'pl-64'
        }`}
      >
        <Topbar 
          currentTab={currentTab} 
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          darkMode={darkMode}
          toggleDarkMode={toggleDarkMode}
          notifications={notifications}
          markAllRead={handleMarkAllRead}
        />

        {/* Dynamic Page Container */}
        <main className="flex-1 p-4 sm:p-6 overflow-y-auto max-w-(screen-2xl) mx-auto w-full">
          {renderActivePage()}
        </main>
      </div>
    </div>
  );
}
