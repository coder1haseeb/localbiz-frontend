'use client';
import { RatingBadge } from '../../components/StarRating';
import { clearSession } from '../../lib/session.js';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function CustomerDashboard() {
  const router = useRouter();
  const [stores, setStores] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [userName, setUserName] = useState('there');
  const [search, setSearch] = useState('');
  const [stats, setStats] = useState({ cartCount: 0 });
  const [loading, setLoading] = useState(true);
  const [loadErrors, setLoadErrors] = useState({});
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (!token) { router.push('/login'); return; }

    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      if (user?.fullName) setUserName(user.fullName.split(' ')[0]);
    } catch { /* Keep the welcome fallback if local data is malformed. */ }

    let active = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    setLoading(true);
    setLoadErrors({});
    const read = async (url, authenticated = false) => {
      const response = await fetch(url, {
        signal: controller.signal, cache: 'no-store',
        ...(authenticated ? { headers: { Authorization: `Bearer ${token}` } } : {}),
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || 'Could not load data.');
      return data.data;
    };
    Promise.allSettled([
      read('/api/v1/stores?limit=50').then(data => {
        if (!Array.isArray(data?.stores)) throw new Error('Invalid stores response.');
        if (active) setStores(data.stores);
      }),
      read('/api/v1/recommendations?limit=5', true).then(data => {
        if (!Array.isArray(data?.products)) throw new Error('Invalid recommendations response.');
        if (active) setRecommendations(data.products);
      }),
      read('/api/v1/cart', true).then(data => {
        if (!Array.isArray(data?.items)) throw new Error('Invalid cart response.');
        if (active) setStats({ cartCount: data.items.length });
      }),
    ]).then(results => {
      if (!active) return;
      const errors = {};
      ['stores', 'recommendations', 'cart'].forEach((key, index) => {
        if (results[index].status === 'rejected') errors[key] = true;
      });
      setLoadErrors(errors);
      setLoading(false);
    }).finally(() => clearTimeout(timeout));
    return () => { active = false; clearTimeout(timeout); controller.abort(); };
  }, [router, reload]);

  const handleLogout = () => {
    clearSession();
    router.replace('/login');
  };

  return (
    <>
      <div className="marketplace-shell flex min-h-screen bg-[#f7f5ef]">
        {/* Sidebar Navigation */}
        <aside className={`marketplace-sidebar h-screen w-72 fixed left-0 top-0 bg-[#efeee7] flex flex-col p-4 space-y-2 font-[var(--font-body-face)] text-[13px] font-medium z-40`}>
          <div className="flex items-center gap-3 px-3 py-6 mb-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#31543d] to-[#a96b4e] flex items-center justify-center text-white">
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>storefront</span>
            </div>
            <div>
              <h1 className="text-lg font-bold text-[#253027] leading-none">LocalBiz</h1>
              <p className="text-[11px] text-slate-500 font-normal">Marketplace</p>
            </div>
          </div>


          <nav className="flex-1 space-y-1">
            <div className="flex items-center gap-3 px-4 py-3 bg-white text-[#31543d] shadow-sm rounded-lg font-semibold">
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>storefront</span>
              <span>Browse</span>
            </div>
            <Link href="/cart" className="flex items-center gap-3 px-4 py-3 text-slate-500 hover:bg-[#eceef0] hover:translate-x-1 transition-all rounded-lg cursor-pointer relative">
              <span className="material-symbols-outlined">shopping_cart</span>
              <span>My Cart</span>
              {stats.cartCount > 0 && (
                <span className="ml-auto bg-[#31543d] text-white text-xs font-bold px-2 py-0.5 rounded-full">
                  {stats.cartCount}
                </span>
              )}
            </Link>
            <Link href="/orders" className="flex items-center gap-3 px-4 py-3 text-slate-500 hover:bg-[#eceef0] hover:translate-x-1 transition-all rounded-lg cursor-pointer">
              <span className="material-symbols-outlined">receipt_long</span>
              <span>My Orders</span>
            </Link>
            <Link href="/notifications" className="flex items-center gap-3 px-4 py-3 text-slate-500 hover:bg-[#eceef0] hover:translate-x-1 transition-all rounded-lg cursor-pointer">
              <span className="material-symbols-outlined">notifications</span>
              <span>Notifications</span>
            </Link>
            <Link href="/profile" className="flex items-center gap-3 px-4 py-3 text-slate-500 hover:bg-[#eceef0] hover:translate-x-1 transition-all rounded-lg cursor-pointer">
              <span className="material-symbols-outlined">account_circle</span>
              <span>Profile</span>
            </Link>
          </nav>

          {/* User Info Card */}
          <div className="p-4 bg-white/60 rounded-2xl border border-white/40">
            <p className="text-xs text-slate-400 uppercase tracking-wide font-semibold mb-1">Welcome</p>
            <p className="text-sm font-bold text-[#253027]">{userName || 'Customer'}</p>
            <p className="text-xs text-slate-500 mt-2">Browse shops and products near you.</p>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full py-3 px-4 text-red-500 font-bold text-sm hover:bg-red-50 rounded-lg transition-all"
          >
            <span className="material-symbols-outlined">logout</span>
            Logout
          </button>
        </aside>

        {/* Main Content */}
        <main className="marketplace-main ml-72 flex-1 p-8 space-y-8">
          {/* Welcome Section */}
          <section className="space-y-2">
            <p className="marketplace-eyebrow">LOCAL SHOPS</p>
            <h1 className="text-4xl font-bold text-[#253027]">Hi, {userName}</h1>
            <p className="text-slate-500">Browse stores and products from local businesses.</p>
            <form role="search" className="flex gap-2 max-w-xl pt-3" onSubmit={event => { event.preventDefault(); const term = search.trim(); if (term) sessionStorage.setItem('localbiz:pendingSearch', term); router.push('/browse'); }}>
              <input aria-label="Search products and stores" placeholder="Search products or stores" value={search} onChange={event => setSearch(event.target.value)} className="flex-1 min-w-0 rounded-lg border border-slate-300 bg-white px-4 py-3" />
              <button type="submit" className="rounded-lg bg-[#31543d] px-5 py-3 text-white font-semibold">Search</button>
            </form>
            <Link href="/nearby" className="inline-flex items-center gap-2 rounded-lg border border-[#31543d] px-4 py-2 text-sm font-semibold text-[#31543d]"><span className="material-symbols-outlined text-lg">near_me</span>Stores near me</Link>
          </section>

          {loading ? <div role="status" aria-live="polite" className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-xl border border-slate-200 bg-white p-10 text-[#31543d]">
            <span aria-hidden="true" className="h-10 w-10 animate-spin rounded-full border-4 border-[#d8ddd2] border-t-[#31543d]" />
            <p className="text-sm font-semibold">Loading your stores, recommendations and cart…</p>
          </div> : <>
          {Object.keys(loadErrors).length > 0 && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <p>Some information could not be loaded. Please try again.</p>
            <button type="button" onClick={() => setReload(value => value + 1)} className="font-semibold underline">Try again</button>
          </div>}
          {/* Quick Stats */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="glass-card rounded-2xl p-6 shadow-sm">
              <div className="flex items-start justify-between mb-4">
                <div className="w-11 h-11 rounded-lg bg-[#31543d]/10 flex items-center justify-center text-[#31543d]">
                  <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>store</span>
                </div>
                <span className="text-xs font-bold text-emerald-600 bg-emerald-100 px-2 py-1 rounded-full">Live</span>
              </div>
              <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-1">Local stores</p>
              <h3 className="text-3xl font-bold text-[#253027]">{loadErrors.stores ? '—' : stores.length}</h3>
              <p className="text-xs text-slate-400 mt-2">Local businesses available</p>
            </div>

            <div className="glass-card rounded-2xl p-6 shadow-sm">
              <div className="flex items-start justify-between mb-4">
                <div className="w-11 h-11 rounded-lg bg-orange-100 flex items-center justify-center text-orange-600">
                  <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>shopping_bag</span>
                </div>
                <span className="text-xs font-bold text-orange-600 bg-orange-100 px-2 py-1 rounded-full">{loadErrors.cart ? '—' : stats.cartCount}</span>
              </div>
              <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-1">In Your Cart</p>
              <h3 className="text-3xl font-bold text-[#253027]">{loadErrors.cart ? '—' : stats.cartCount}</h3>
              <Link href="/cart" className="text-xs text-[#31543d] font-semibold mt-2 inline-block hover:underline">View Cart →</Link>
            </div>

            <div className="glass-card rounded-2xl p-6 shadow-sm">
              <div className="flex items-start justify-between mb-4">
                <div className="w-11 h-11 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600">
                  <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>favorite</span>
                </div>
                <span className="text-xs font-bold text-blue-600 bg-blue-100 px-2 py-1 rounded-full">History</span>
              </div>
              <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-1">Your Orders</p>
              <Link href="/orders" className="text-xs text-[#31543d] font-semibold mt-2 inline-block hover:underline">View order history →</Link>
              <p className="text-xs text-slate-400 mt-2">Track your purchases</p>
            </div>
          </section>

          <section className="mb-10">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="text-2xl font-bold text-[#253027]">Recommended for you</h2><Link href="/recommendations" className="text-sm font-semibold text-[#31543d] underline">View all recommendations →</Link></div>
            {loadErrors.recommendations ? <p className="rounded-lg border border-amber-200 bg-white p-6 text-sm text-slate-600">Recommendations could not be loaded. Please try again.</p> : recommendations.length === 0 ? <p className="rounded-lg border border-slate-200 bg-white p-6 text-sm text-slate-600">Browse or search products to find recommendations for your interests.</p> : <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4 w-full">
              {recommendations.map(product => <Link key={product._id} href={`/product/${product._id}`} className="min-w-0 bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-[#31543d] transition-colors">
                {product.images?.[0] ? <img src={product.images[0]} alt="" className="w-full h-28 object-cover" /> : <div className="w-full h-28 bg-slate-100 flex items-center justify-center"><span className="material-symbols-outlined text-slate-400">inventory_2</span></div>}
                <div className="p-3"><h3 className="text-sm font-semibold line-clamp-2">{product.name}</h3><p className="truncate text-xs text-slate-500">{product.business?.storeName}</p><RatingBadge rating={product.rating} count={product.totalReviews} hideEmpty /><p className="text-sm text-[#31543d] mt-1">Rs. {product.price?.toLocaleString()}</p></div>
              </Link>)}
            </div>}
          </section>

          {/* Stores Section */}
          <section className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-[#253027] flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#31543d]" style={{ fontVariationSettings: "'FILL' 1" }}>store</span>
                  Local stores
                </h2>
                <p className="text-sm text-slate-500 mt-1">Browse local stores and see what they offer.</p>
              </div>
              <div className="flex flex-wrap items-center gap-4">
              <Link href="/stores" className="text-sm font-semibold text-[#31543d] underline">View all stores →</Link>
              <Link href="/cart" className="flex items-center gap-2 px-4 py-2 bg-[#31543d] text-white text-sm font-semibold rounded-xl hover:shadow-lg hover:shadow-indigo-500/25 transition-all">
                <span className="material-symbols-outlined text-base">shopping_cart</span>
                {loadErrors.cart ? 'View cart' : `Cart (${stats.cartCount})`}
              </Link>
              </div>
            </div>

            {loadErrors.stores ? <div className="glass-card rounded-xl p-10 text-center text-sm text-slate-600">Stores could not be loaded. Please try again.</div> : stores.length === 0 ? (
              <div className="glass-card rounded-2xl p-16 text-center">
                <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <span className="material-symbols-outlined text-3xl text-slate-400">store</span>
                </div>
                <p className="text-[#253027] font-bold text-lg">No verified stores available yet</p>
                <p className="text-slate-500 text-sm mt-1">Please check back soon.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {stores.map(store => (
                  <Link key={store._id} href={`/store/${store._id}`} className="glass-card rounded-2xl overflow-hidden hover:border-[#9caf9f] transition-colors group">
                    <div className="h-40 w-full bg-[#e0e8dc] relative overflow-hidden flex items-center justify-center border-b border-slate-200">
                      {store.coverImage || store.logo
                        ? <img src={store.coverImage || store.logo} alt="" className="absolute inset-0 w-full h-full object-cover" />
                        : <span className="material-symbols-outlined text-4xl text-[#31543d]" aria-hidden="true">store</span>}                      <div className="absolute top-3 left-3 bg-white/90 backdrop-blur px-2.5 py-1 rounded-lg text-[10px] font-bold text-emerald-600 bg-emerald-100">
                        Verified
                      </div>
                      {store.rating && (
                        <div className="absolute top-3 right-3 bg-white/90 backdrop-blur px-2.5 py-1 rounded-lg text-[10px] font-bold text-[#253027]">
                          ⭐ {store.rating.toFixed(1)}
                        </div>
                      )}
                    </div>
                    <div className="p-4 space-y-3">
                      <div>
                        <h6 className="font-bold text-[#253027] truncate text-sm">{store.storeName}</h6>
                        <p className="text-xs text-slate-500 truncate">{store.city || 'Local'}</p><RatingBadge rating={store.rating} count={store.totalReviews} hideEmpty />
                      </div>
                      {store.description && (
                        <p className="text-xs text-slate-500 line-clamp-2">{store.description}</p>
                      )}
                      <div className="flex items-center justify-between pt-1 border-t border-slate-200">
                        <span className="text-[#31543d] font-bold text-xs">
                          {store.category?.name || 'Local Store'}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-emerald-100 text-emerald-700">
                          Active
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
          </>}
        </main>
        </div>
      </>
    );
  }
