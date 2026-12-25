import React, { useState, useEffect } from 'react';
import api from '../api';
import { AlertCircle, CheckCircle, Clock, PlusCircle, ChevronDown, ChevronUp, AlertTriangle, Plus, Minus, Trash2, Search, ShoppingCart, X, Camera, Upload, Star } from 'lucide-react';
import Swal from 'sweetalert2';
import SignatureCanvas from 'react-signature-canvas';

const formatRate = (rate, unit) => {
  if (rate === undefined || rate === null || Number(rate) <= 0) return '₹0/-';
  return `₹${Number(rate)}/-${unit ? ` ${unit}` : ''}`;
};

const TaskCard = ({ task, rateList = [], onComplete }) => {
  const [comment, setComment] = useState('');
  const [files, setFiles] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState('none');
  const [paymentSlips, setPaymentSlips] = useState([]);
  const [locationStr, setLocationStr] = useState('');
  const [rating, setRating] = useState(0);
  const [cartItems, setCartItems] = useState([]);
  const [rateSearch, setRateSearch] = useState('');
  const [rateCategory, setRateCategory] = useState('All');
  const [customTitle, setCustomTitle] = useState('');
  const [customAmount, setCustomAmount] = useState('');
  const sigCanvas = React.useRef(null);

  const syncCart = (nextCart) => {
    setCartItems(nextCart);
    const nextTotal = nextCart.reduce((sum, item) => sum + item.rate * item.qty, 0);
    setPaymentAmount(nextTotal > 0 ? String(nextTotal) : '');
  };

  const addToCart = (rateItem) => {
    const existing = cartItems.find((c) => c.cartKey === rateItem._id);
    if (existing) {
      syncCart(
        cartItems.map((c) => (c.cartKey === rateItem._id ? { ...c, qty: c.qty + 1 } : c))
      );
    } else {
      syncCart([
        ...cartItems,
        {
          cartKey: rateItem._id,
          itemId: rateItem._id,
          title: rateItem.title,
          category: rateItem.category || 'General',
          rate: Number(rateItem.rate) || 0,
          unit: rateItem.unit || '',
          qty: 1
        }
      ]);
    }
  };

  const addCustomToCart = () => {
    const trimmed = customTitle.trim();
    const amount = Number(customAmount);
    if (!trimmed || Number.isNaN(amount) || amount <= 0) {
      Swal.fire('Invalid Input', 'Please enter both custom service/charge name and valid amount.', 'warning');
      return;
    }
    syncCart([
      ...cartItems,
      {
        cartKey: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        itemId: null,
        title: trimmed,
        category: 'Custom',
        rate: amount,
        unit: '',
        qty: 1
      }
    ]);
    setCustomTitle('');
    setCustomAmount('');
  };

  const updateCartQty = (cartKey, delta) => {
    const nextCart = cartItems
      .map((c) => (c.cartKey === cartKey ? { ...c, qty: c.qty + delta } : c))
      .filter((c) => c.qty > 0);
    syncCart(nextCart);
  };

  const removeFromCart = (cartKey) => {
    syncCart(cartItems.filter((c) => c.cartKey !== cartKey));
  };

  const cartTotal = cartItems.reduce((sum, item) => sum + item.rate * item.qty, 0);
  const rateCategories = ['All', ...Array.from(new Set(rateList.map((i) => i.category).filter(Boolean)))];
  const filteredRates = rateList.filter((item) => {
    const matchesCategory = rateCategory === 'All' || item.category === rateCategory;
    const matchesSearch =
      !rateSearch.trim() || item.title.toLowerCase().includes(rateSearch.trim().toLowerCase());
    return matchesCategory && matchesSearch;
  });

  useEffect(() => {
    if (task.status !== 'completed') {
      getLocation();
    }
  }, [task.status]);

  const getLocation = () => {
    setLocationStr('Fetching location...');
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocationStr(`${position.coords.latitude}, ${position.coords.longitude}`);
        },
        (error) => {
          setLocationStr('Location Access Denied');
        }
      );
    } else {
      setLocationStr('Geolocation not supported');
    }
  };

  return (
    <div className={`p-4 rounded-xl border ${task.type === 'emergency' ? 'border-red-200 bg-red-50' : 'border-white bg-white'} shadow-sm`}>
      <div className="flex justify-between items-start mb-2">
        <h5 className={`font-bold ${task.type === 'emergency' ? 'text-red-700' : 'text-gray-800'}`}>
          {task.title}
        </h5>
        {task.type === 'emergency' && (
          <span className="bg-red-100 text-red-600 text-xs px-2 py-0.5 rounded-md font-bold">Emergency</span>
        )}
        {task.type === 'additional' && (
          <span className="bg-blue-100 text-blue-600 text-xs px-2 py-0.5 rounded-md font-bold">Self Assigned</span>
        )}
      </div>
      <p className="text-gray-600 text-sm mb-2">{task.description}</p>
      {task.problem && <p className="text-sm text-red-600 mb-1 font-medium">Problem: {task.problem}</p>}
      {task.serviceCharge > 0 && <p className="text-sm text-emerald-600 mb-4 font-medium">Service Charge: ₹{task.serviceCharge}</p>}
      
      {(task.customer_name || task.customer_mobile || task.customer_address) && (
        <div className="mb-4 bg-gray-50 p-3 rounded-lg border border-gray-100 text-sm">
          <p className="font-semibold text-gray-700 mb-1">Customer Details:</p>
          {task.customer_name && <p className="text-gray-600"><span className="font-medium">Name:</span> {task.customer_name}</p>}
          {task.customer_mobile && <p className="text-gray-600"><span className="font-medium">Mobile:</span> <a href={`tel:${task.customer_mobile}`} className="text-blue-600 hover:underline">{task.customer_mobile}</a></p>}
          {task.customer_address && <p className="text-gray-600"><span className="font-medium">Address:</span> {task.customer_address}</p>}
        </div>
      )}
      
      {task.images && task.images.length > 0 && task.status !== 'completed' && (
        <div className="mb-4">
          <span className="text-xs text-gray-500 font-semibold block mb-1">Attached Images:</span>
          <div className="flex flex-wrap gap-2">
            {task.images.map((img, i) => (
              <a key={i} href={img} target="_blank" rel="noreferrer" className="block relative w-12 h-12 rounded-md overflow-hidden border border-gray-200 hover:border-blue-400 transition-colors">
                <img src={img} alt="Task attachment" className="w-full h-full object-cover" />
              </a>
            ))}
          </div>
        </div>
      )}

      {task.status !== 'completed' ? (
        <div className="mt-4 space-y-3">
          <input 
            type="text" 
            placeholder="Add comment (optional)" 
            className="w-full text-sm px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          <div className="flex gap-2">
            <label className="flex-1 cursor-pointer flex items-center justify-center gap-2 py-2 bg-blue-50 text-blue-700 rounded-lg text-sm font-semibold hover:bg-blue-100 transition-colors border border-blue-200 shadow-sm">
              <Upload size={16}/> Gallery
              <input 
                type="file" 
                multiple
                accept="image/*"
                onChange={(e) => setFiles(prev => [...prev, ...Array.from(e.target.files)])}
                className="hidden"
              />
            </label>
            <label className="flex-1 cursor-pointer flex items-center justify-center gap-2 py-2 bg-emerald-50 text-emerald-700 rounded-lg text-sm font-semibold hover:bg-emerald-100 transition-colors border border-emerald-200 shadow-sm">
              <Camera size={16}/> Camera
              <input 
                type="file" 
                accept="image/*"
                capture="environment"
                onChange={(e) => setFiles(prev => [...prev, ...Array.from(e.target.files)])}
                className="hidden"
              />
            </label>
          </div>
          
          {files.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2 p-2 bg-gray-50 rounded-lg border border-gray-100">
              {files.map((f, i) => (
                <div key={i} className="relative w-14 h-14 rounded-lg border border-gray-200 overflow-hidden shadow-sm group">
                  <img src={URL.createObjectURL(f)} alt="Preview" className="w-full h-full object-cover" />
                  <button 
                    onClick={() => setFiles(prev => prev.filter((_, idx) => idx !== i))} 
                    className="absolute top-0 right-0 bg-red-500/80 hover:bg-red-600 text-white p-1 rounded-bl-lg backdrop-blur-sm transition-colors"
                  >
                    <X size={12}/>
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex gap-2 items-center bg-gray-50 p-2 rounded-lg border border-gray-100">
            <button 
              type="button" 
              onClick={getLocation} 
              className="bg-blue-100 text-blue-700 px-3 py-1.5 rounded-md text-sm font-semibold hover:bg-blue-200 transition-colors whitespace-nowrap"
            >
              Get My Location
            </button>
            <span className="text-xs text-gray-600 truncate">{locationStr || 'Location not captured'}</span>
          </div>

          <button 
            disabled={isUploading}
            onClick={() => {
              if (task.type === 'additional') {
                setIsUploading(true);
                onComplete(task._id, { comment, files, completionLocation: locationStr }).finally(() => setIsUploading(false));
              } else {
                setShowCompleteModal(true);
              }
            }}
            className={`w-full py-2 rounded-lg text-white text-sm font-bold transition-colors flex justify-center items-center gap-2 disabled:opacity-70 ${task.type === 'emergency' ? 'bg-red-600 hover:bg-red-700 shadow-sm shadow-red-200' : 'bg-blue-600 hover:bg-blue-700 shadow-sm shadow-blue-200'}`}
          >
            {isUploading ? <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-white"></div> : <CheckCircle size={16} />}
            {isUploading ? 'Uploading...' : 'Mark as Completed'}
          </button>
        </div>
      ) : (
        <div className="mt-4 pt-3 border-t border-gray-100">
          <p className="text-sm text-emerald-600 flex items-center gap-1 font-semibold"><CheckCircle size={14}/> Completed</p>
          {task.serviceItems && task.serviceItems.length > 0 && (
            <div className="mt-2 bg-emerald-50/70 border border-emerald-100 rounded-lg p-2.5 space-y-1">
              <p className="text-xs font-bold text-emerald-800">Service Bill Items:</p>
              {task.serviceItems.map((si, idx) => (
                <div key={idx} className="flex justify-between text-xs text-gray-700">
                  <span className="truncate pr-2">{si.title} × {si.qty}</span>
                  <span className="font-semibold shrink-0">₹{si.total ?? si.rate * si.qty}</span>
                </div>
              ))}
            </div>
          )}
          {task.paymentAmount > 0 && (
            <p className="text-xs text-gray-700 mt-1 font-medium bg-gray-50 px-2 py-1 rounded">
              Payment Collected: ₹{task.paymentAmount} ({task.paymentMode})
            </p>
          )}
          {task.comment && <p className="text-xs text-gray-500 mt-1 bg-gray-50 p-2 rounded border border-gray-100">"{task.comment}"</p>}
          {task.images && task.images.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {task.images.map((img, i) => (
                <a key={i} href={img} target="_blank" rel="noreferrer" className="block relative w-12 h-12 rounded-md overflow-hidden border border-gray-200 hover:border-blue-400 transition-colors">
                  <img src={img} alt="Task proof" className="w-full h-full object-cover" />
                </a>
              ))}
            </div>
          )}
          {task.paymentSlipUrls && task.paymentSlipUrls.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              <span className="text-xs text-blue-600 font-semibold w-full block">Payment Slips:</span>
              {task.paymentSlipUrls.map((img, i) => (
                <a key={i} href={img} target="_blank" rel="noreferrer" className="block relative w-12 h-12 rounded-md overflow-hidden border border-gray-200 hover:border-blue-400 transition-colors">
                  <img src={img} alt="Payment slip" className="w-full h-full object-cover" />
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {showCompleteModal && (
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-[60]">
          <div className="bg-white rounded-2xl p-5 sm:p-6 w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-start justify-between gap-3 mb-4 pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                  <ShoppingCart size={20} className="text-emerald-600" /> Complete Task & Calculate Bill
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Rate list se services add karein aur final price customer ko batayein.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCompleteModal(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            </div>

            {/* Rate List Add-to-Cart Section */}
            <div className="mb-5 space-y-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={rateSearch}
                    onChange={(e) => setRateSearch(e.target.value)}
                    placeholder="Search rate list (e.g. Fan, MCB, Switch, CCTV)..."
                    className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-gray-50 focus:bg-white"
                  />
                </div>
                <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                  {rateCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setRateCategory(cat)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border transition-colors ${
                        rateCategory === cat
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border border-gray-200 rounded-xl max-h-52 overflow-y-auto divide-y divide-gray-100 bg-gray-50/40">
                {filteredRates.length === 0 ? (
                  <div className="p-4 text-center text-xs text-gray-500">
                    No matching rate list items found.
                  </div>
                ) : (
                  filteredRates.map((item) => {
                    const inCart = cartItems.find((c) => c.cartKey === item._id);
                    return (
                      <div
                        key={item._id}
                        className="flex items-center justify-between gap-3 px-3 py-2.5 bg-white hover:bg-blue-50/30 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-gray-800 truncate">{item.title}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                              {item.category || 'General'}
                            </span>
                            <span className="text-xs font-bold text-emerald-700">
                              {formatRate(item.rate, item.unit)}
                            </span>
                          </div>
                        </div>

                        {inCart ? (
                          <div className="flex items-center gap-1.5 shrink-0 bg-emerald-50 border border-emerald-200 rounded-lg p-1">
                            <button
                              type="button"
                              onClick={() => updateCartQty(item._id, -1)}
                              className="w-6 h-6 rounded bg-white text-emerald-700 hover:bg-emerald-100 flex items-center justify-center shadow-xs"
                            >
                              <Minus size={13} />
                            </button>
                            <span className="w-6 text-center text-xs font-bold text-emerald-900">
                              {inCart.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(item._id, 1)}
                              className="w-6 h-6 rounded bg-emerald-600 text-white hover:bg-emerald-700 flex items-center justify-center shadow-xs"
                            >
                              <Plus size={13} />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => addToCart(item)}
                            className="shrink-0 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1 transition-colors"
                          >
                            <Plus size={13} /> Add
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Custom Charge Input */}
              <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 space-y-2">
                <p className="text-xs font-bold text-amber-900">
                  + Custom Charge (Agar item rate list mein na ho)
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="Charge / Material name (e.g. Extra Wire, Parts)"
                    className="flex-1 px-3 py-2 text-xs sm:text-sm border border-amber-200 rounded-lg bg-white focus:ring-2 focus:ring-amber-400 outline-none"
                  />
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="1"
                      step="any"
                      value={customAmount}
                      onChange={(e) => setCustomAmount(e.target.value)}
                      placeholder="₹ Amount"
                      className="w-28 px-3 py-2 text-xs sm:text-sm border border-amber-200 rounded-lg bg-white focus:ring-2 focus:ring-amber-400 outline-none font-semibold"
                    />
                    <button
                      type="button"
                      onClick={addCustomToCart}
                      className="px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center gap-1 shrink-0 transition-colors"
                    >
                      <Plus size={14} /> Add Custom
                    </button>
                  </div>
                </div>
              </div>

              {/* Cart Summary */}
              {cartItems.length > 0 && (
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                      Selected Services Cart ({cartItems.reduce((s, i) => s + i.qty, 0)} items)
                    </span>
                    <button
                      type="button"
                      onClick={() => syncCart([])}
                      className="text-xs font-semibold text-red-600 hover:underline"
                    >
                      Clear Cart
                    </button>
                  </div>

                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {cartItems.map((ci) => (
                      <div
                        key={ci.cartKey}
                        className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-emerald-100 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p className="font-semibold text-gray-800 truncate">{ci.title}</p>
                            {ci.category === 'Custom' && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 shrink-0">
                                Custom
                              </span>
                            )}
                          </div>
                          <p className="text-gray-500">
                            {formatRate(ci.rate, ci.unit)} × {ci.qty} ={' '}
                            <span className="font-bold text-gray-800">₹{ci.rate * ci.qty}</span>
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateCartQty(ci.cartKey, -1)}
                            className="w-6 h-6 rounded bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-700"
                          >
                            <Minus size={12} />
                          </button>
                          <span className="w-5 text-center font-bold">{ci.qty}</span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(ci.cartKey, 1)}
                            className="w-6 h-6 rounded bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-700"
                          >
                            <Plus size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeFromCart(ci.cartKey)}
                            className="w-6 h-6 rounded text-red-500 hover:bg-red-50 flex items-center justify-center ml-1"
                            title="Remove"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-2 border-t border-emerald-200 flex items-center justify-between">
                    <span className="text-sm font-bold text-emerald-900">Final Price (Customer Bill)</span>
                    <span className="text-xl font-extrabold text-emerald-700">₹{cartTotal}/-</span>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  Payment Collected (₹) {cartTotal > 0 && <span className="text-xs font-normal text-emerald-600">(Auto-filled from cart)</span>}
                </label>
                <input 
                  type="number" 
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-bold text-gray-800"
                  value={paymentAmount}
                  onChange={e => setPaymentAmount(e.target.value)}
                  placeholder="0"
                />
              </div>
              
              {Number(paymentAmount) > 0 && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Payment Mode</label>
                  <select 
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none bg-white"
                    value={paymentMode}
                    onChange={e => setPaymentMode(e.target.value)}
                  >
                    <option value="none">Select Mode</option>
                    <option value="cash">Cash</option>
                    <option value="online">Online</option>
                  </select>
                </div>
              )}

              {paymentMode === 'online' && Number(paymentAmount) > 0 && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Upload Payment Slips</label>
                  <input 
                    type="file" 
                    multiple
                    accept="image/*"
                    onChange={(e) => setPaymentSlips(Array.from(e.target.files))}
                    className="w-full text-sm text-gray-500 file:mr-4 file:py-1.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 outline-none border border-gray-200 rounded-lg cursor-pointer"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1 mt-4">Customer Signature</label>
              <div className="border border-gray-300 rounded-xl overflow-hidden bg-gray-50 h-32">
                <SignatureCanvas 
                  ref={sigCanvas} 
                  penColor='black'
                  canvasProps={{className: 'w-full h-full'}} 
                />
              </div>
              <button type="button" onClick={() => sigCanvas.current && sigCanvas.current.clear()} className="text-xs text-red-600 mt-1 font-medium hover:underline">Clear Signature</button>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1 mt-4">Service Rating</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map(star => (
                  <button 
                    key={star} 
                    type="button" 
                    onClick={() => setRating(star)}
                    className="focus:outline-none"
                  >
                    <Star 
                      size={32} 
                      className={star <= rating ? 'text-yellow-400 fill-current' : 'text-gray-300'} 
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-3 pt-6">
              <button 
                type="button" 
                disabled={isUploading}
                onClick={() => setShowCompleteModal(false)}
                className="flex-1 py-2.5 border border-gray-300 rounded-xl text-gray-700 font-bold hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button 
                onClick={async () => {
                  setIsUploading(true);
                  const signatureData = sigCanvas.current && !sigCanvas.current.isEmpty() ? sigCanvas.current.getCanvas().toDataURL('image/png') : null;
                  const serviceItemsPayload = cartItems.map(({ itemId, title, category, rate, unit, qty }) => ({
                    itemId,
                    title,
                    category,
                    rate,
                    unit,
                    qty,
                    total: rate * qty
                  }));
                  await onComplete(task._id, {
                    comment,
                    files,
                    paymentAmount,
                    paymentMode,
                    paymentSlips,
                    serviceItems: serviceItemsPayload,
                    completionLocation: locationStr,
                    customer_signature: signatureData,
                    customer_rating: rating
                  });
                  setIsUploading(false);
                  setShowCompleteModal(false);
                }}
                disabled={isUploading}
                className="flex-1 py-2.5 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-colors flex justify-center items-center"
              >
                {isUploading ? <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div> : 'Confirm & Complete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default function TaskList() {
  const [groupedTasks, setGroupedTasks] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTask, setNewTask] = useState({ title: '', description: '', locationStr: '' });

  useEffect(() => {
    if (showAddModal) {
      getNewLocation();
    }
  }, [showAddModal]);

  const getNewLocation = () => {
    setNewTask(prev => ({ ...prev, locationStr: 'Fetching location...' }));
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setNewTask(prev => ({ ...prev, locationStr: `${position.coords.latitude}, ${position.coords.longitude}` }));
        },
        (error) => {
          setNewTask(prev => ({ ...prev, locationStr: 'Location Access Denied' }));
        }
      );
    } else {
      setNewTask(prev => ({ ...prev, locationStr: 'Geolocation not supported' }));
    }
  };
  const [newFiles, setNewFiles] = useState([]);
  const [isAdding, setIsAdding] = useState(false);
  const [expandedRows, setExpandedRows] = useState({});
  
  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [rateList, setRateList] = useState([]);

  const user = JSON.parse(localStorage.getItem('user') || '{}');

  useEffect(() => {
    api.get('/staff/rate-list')
      .then((res) => {
        setRateList(res.data.data || []);
      })
      .catch(() => {
        console.error('Error fetching rate list');
      });
  }, []);

  const fetchGroupedTasks = async (pageToFetch = 1) => {
    setLoading(true);
    try {
      const res = await api.get(`/staff/tasks/grouped?page=${pageToFetch}&limit=10`);
      setGroupedTasks(res.data.data || []);
      setTotalPages(res.data.pages || 1);
      setPage(res.data.page || 1);
    } catch (err) {
      console.error('Error fetching grouped tasks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGroupedTasks(page);
  }, [page]);

  const handleComplete = async (taskId, data) => {
    try {
      const { comment, files, paymentAmount, paymentMode, paymentSlips, serviceItems, completionLocation, customer_signature, customer_rating } = data;
      let imageUrls = [];
      let paymentSlipUrls = [];

      if (files && files.length > 0) {
        const formData = new FormData();
        files.forEach(file => formData.append('files', file));
        const uploadRes = await api.post('/upload/upload-files', formData);
        if (uploadRes.data.success) {
          imageUrls = uploadRes.data.urls;
        }
      }

      if (paymentSlips && paymentSlips.length > 0) {
        const slipData = new FormData();
        paymentSlips.forEach(file => slipData.append('files', file));
        const slipRes = await api.post('/upload/upload-files', slipData);
        if (slipRes.data.success) {
          paymentSlipUrls = slipRes.data.urls;
        }
      }

      await api.put(`/staff/tasks/${taskId}`, { 
          status: 'completed', 
          comment: comment || '', 
          images: imageUrls,
          paymentAmount: Number(paymentAmount) || 0,
          paymentMode: paymentMode || 'none',
          paymentSlipUrls,
          serviceItems: serviceItems || [],
          completionLocation,
          customer_signature,
          customer_rating
      });
      
      Swal.fire({
        icon: 'success',
        title: 'Task Completed!',
        text: 'Your task has been successfully marked as completed.',
        confirmButtonColor: '#4f46e5'
      });

      // Refresh the current page
      fetchGroupedTasks(page);
    } catch (err) {
      alert('Error updating task');
    }
  };

  const handleAddAdditionalTask = async (e) => {
    e.preventDefault();
    setIsAdding(true);
    try {
      let imageUrls = [];
      if (newFiles && newFiles.length > 0) {
        const formData = new FormData();
        newFiles.forEach(file => formData.append('files', file));
        const uploadRes = await api.post('/upload/upload-files', formData);
        if (uploadRes.data.success) {
          imageUrls = uploadRes.data.urls;
        }
      }

      await api.post('/staff/tasks', { ...newTask, date: new Date().toISOString().split('T')[0], type: 'additional', images: imageUrls, completionLocation: newTask.locationStr });
      
      Swal.fire({
        icon: 'success',
        title: 'Task Logged!',
        text: 'Your additional task has been successfully logged.',
        confirmButtonColor: '#4f46e5'
      });

      setShowAddModal(false);
      setNewTask({ title: '', description: '', locationStr: '' });
      setNewFiles([]);
      fetchGroupedTasks(1); // Back to page 1 to see the new task
    } catch (err) {
      alert('Error adding task');
    } finally {
      setIsAdding(false);
    }
  };

  const toggleRow = (dateStr) => {
    setExpandedRows(prev => ({ ...prev, [dateStr]: !prev[dateStr] }));
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto qs-page">
      {/* Welcome Banner */}
      <div className="qs-hero p-7 md:p-8">
        <div className="relative z-10">
          <h2 className="text-2xl md:text-3xl font-extrabold mb-2">
            Good {new Date().getHours() < 12 ? 'Morning' : 'Afternoon'}, {user.name}!
          </h2>
          <p className="text-slate-300 max-w-xl text-sm md:text-base">
            View your assigned tasks, build customer bills from the rate list, and log additional work.
          </p>
        </div>
      </div>

      {/* Header */}
      <div className="qs-card flex flex-col sm:flex-row justify-between items-start sm:items-center p-6 gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">My Task History</h2>
          <p className="text-slate-500 text-sm mt-0.5">View your assigned and completed tasks organized by date.</p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="qs-btn-primary px-5 py-2.5 flex items-center gap-2 text-sm cursor-pointer"
        >
          <PlusCircle size={18} /> Log Additional Work
        </button>
      </div>

      {/* Table */}
      <div className="qs-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="qs-table-head">
              <tr>
                <th className="px-6 py-4 w-1/4">Date</th>
                <th className="px-6 py-4 w-1/2">Tasks</th>
                <th className="px-6 py-4 w-1/4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                    <td colSpan="3" className="px-6 py-12 text-center text-gray-500">
                        <div className="flex justify-center mb-2">
                            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
                        </div>
                        Loading your tasks...
                    </td>
                </tr>
              ) : (!groupedTasks || groupedTasks.length === 0) ? (
                <tr>
                    <td colSpan="3" className="px-6 py-8 text-center text-gray-500">
                        No tasks found in your history.
                    </td>
                </tr>
              ) : (
                groupedTasks.map((group) => {
                  const tasks = group.tasks || [];
                  const isExpanded = !!expandedRows[group.date];
                  const firstTaskTitle = tasks[0]?.title || "No Title";
                  const remainingCount = tasks.length - 1;
                  const allCompleted = tasks.every(t => t.status === 'completed');
                  const hasEmergency = tasks.some(t => t.type === 'emergency' && t.status !== 'completed');

                  return (
                    <React.Fragment key={group.date}>
                      {/* Main Group Row */}
                      <tr 
                        className="hover:bg-gray-50 cursor-pointer transition-colors group"
                        onClick={() => toggleRow(group.date)}
                      >
                        <td className="px-6 py-4 font-medium text-gray-800">
                            {group.date}
                        </td>
                        <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                                <span className={`font-medium ${hasEmergency ? 'text-red-600' : 'text-gray-800'}`}>
                                    {firstTaskTitle}
                                </span>
                                {remainingCount > 0 && (
                                    <span className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded-full font-medium">
                                        + {remainingCount} more
                                    </span>
                                )}
                                {hasEmergency && (
                                    <AlertTriangle size={14} className="text-red-500" />
                                )}
                            </div>
                        </td>
                        <td className="px-6 py-4">
                            <div className="flex justify-between items-center">
                                {allCompleted ? (
                                    <span className="inline-flex items-center gap-1 text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-lg text-xs font-semibold border border-emerald-200">
                                        <CheckCircle size={14}/> All Completed
                                    </span>
                                ) : (
                                    <span className="inline-flex items-center gap-1 text-amber-600 bg-amber-50 px-2.5 py-1 rounded-lg text-xs font-semibold border border-amber-200">
                                        <Clock size={14}/> Pending Actions
                                    </span>
                                )}
                                <div className="text-gray-400 group-hover:text-gray-600 transition-colors">
                                    {isExpanded ? <ChevronUp size={20}/> : <ChevronDown size={20}/>}
                                </div>
                            </div>
                        </td>
                      </tr>

                      {/* Expanded Details Row */}
                      {isExpanded && (
                        <tr>
                            <td colSpan="3" className="bg-gray-50/50 p-0 border-b-2 border-blue-100">
                                <div className="p-6 bg-blue-50/30 border-l-4 border-blue-400 m-4 rounded-r-xl shadow-inner">
                                    <h4 className="text-sm font-bold text-gray-500 mb-4 uppercase tracking-wider">Detailed Tasks for {group.date}</h4>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                        {tasks.map(task => (
                                            <TaskCard key={task._id} task={task} rateList={rateList} onComplete={handleComplete} />
                                        ))}
                                    </div>
                                </div>
                            </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination Controls */}
        {!loading && totalPages > 1 && (
            <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 flex items-center justify-between">
                <span className="text-sm text-gray-600">
                    Page <span className="font-semibold text-gray-800">{page}</span> of <span className="font-semibold text-gray-800">{totalPages}</span>
                </span>
                <div className="flex gap-2">
                    <button 
                        disabled={page === 1}
                        onClick={() => setPage(page - 1)}
                        className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                        Previous
                    </button>
                    <button 
                        disabled={page === totalPages}
                        onClick={() => setPage(page + 1)}
                        className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                        Next
                    </button>
                </div>
            </div>
        )}
      </div>

      {/* Add Task Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl animate-in zoom-in-95 duration-200">
            <h3 className="text-xl font-bold text-gray-800 mb-2">Log Additional Task</h3>
            <p className="text-sm text-gray-500 mb-6">Did you complete something that wasn't assigned? Log it here.</p>
            <form onSubmit={handleAddAdditionalTask} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Task Title</label>
                <input 
                  type="text" 
                  required
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow"
                  value={newTask.title}
                  onChange={e => setNewTask({...newTask, title: e.target.value})}
                  placeholder="e.g. Fixed printer"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Description</label>
                <textarea 
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none transition-shadow resize-none"
                  rows="3"
                  value={newTask.description}
                  onChange={e => setNewTask({...newTask, description: e.target.value})}
                  placeholder="Briefly describe what was done..."
                ></textarea>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Upload Images (Optional)</label>
                <div className="flex gap-2">
                  <label className="flex-1 cursor-pointer flex items-center justify-center gap-2 py-2.5 bg-blue-50 text-blue-700 rounded-xl text-sm font-semibold hover:bg-blue-100 transition-colors border border-blue-200 shadow-sm">
                    <Upload size={18}/> Gallery
                    <input 
                      type="file" 
                      multiple
                      accept="image/*"
                      onChange={(e) => setNewFiles(prev => [...prev, ...Array.from(e.target.files)])}
                      className="hidden"
                    />
                  </label>
                  <label className="flex-1 cursor-pointer flex items-center justify-center gap-2 py-2.5 bg-emerald-50 text-emerald-700 rounded-xl text-sm font-semibold hover:bg-emerald-100 transition-colors border border-emerald-200 shadow-sm">
                    <Camera size={18}/> Camera
                    <input 
                      type="file" 
                      accept="image/*"
                      capture="environment"
                      onChange={(e) => setNewFiles(prev => [...prev, ...Array.from(e.target.files)])}
                      className="hidden"
                    />
                  </label>
                </div>
                {newFiles.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3 p-3 bg-gray-50 rounded-xl border border-gray-100">
                    {newFiles.map((f, i) => (
                      <div key={i} className="relative w-16 h-16 rounded-xl border border-gray-200 overflow-hidden shadow-sm group">
                        <img src={URL.createObjectURL(f)} alt="Preview" className="w-full h-full object-cover" />
                        <button 
                          type="button"
                          onClick={() => setNewFiles(prev => prev.filter((_, idx) => idx !== i))} 
                          className="absolute top-0 right-0 bg-red-500/80 hover:bg-red-600 text-white p-1 rounded-bl-xl backdrop-blur-sm transition-colors"
                        >
                          <X size={14}/>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-2 items-center bg-gray-50 p-2 rounded-xl border border-gray-100">
                <button 
                  type="button" 
                  onClick={getNewLocation} 
                  className="bg-blue-100 text-blue-700 px-3 py-1.5 rounded-lg text-sm font-semibold hover:bg-blue-200 transition-colors whitespace-nowrap"
                >
                  Get My Location
                </button>
                <span className="text-xs text-gray-600 truncate">{newTask.locationStr || 'Location not captured'}</span>
              </div>

              <div className="flex gap-3 pt-4">
                <button 
                  type="button" 
                  disabled={isAdding}
                  onClick={() => {setShowAddModal(false); setNewFiles([]);}}
                  className="flex-1 py-2.5 border border-gray-300 rounded-xl text-gray-700 font-bold hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  disabled={isAdding}
                  className="flex-1 py-2.5 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 shadow-md shadow-blue-200 transition-colors flex justify-center items-center"
                >
                  {isAdding ? <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white"></div> : 'Save Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
