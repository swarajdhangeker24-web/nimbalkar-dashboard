"use client";

import { useState, useRef, useEffect } from "react";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area
} from "recharts";
import { 
  UploadCloud, ArrowUpRight, ArrowDownRight, Info,
  LayoutDashboard, BarChart2, PieChart, Users, PackageSearch, Settings, Calendar, ChevronDown, Sparkles, Database
} from "lucide-react";
import layoutStyles from "./layout.module.css";
import styles from "./page.module.css";

export default function DashboardPage() {
  const [data, setData] = useState([]);
  const [inventoryMap, setInventoryMap] = useState({}); // To store bulk inventory data
  const [activeTab, setActiveTab] = useState("summary");
  const [isDragging, setIsDragging] = useState(false);
  const [dateRange, setDateRange] = useState(30); 
  const [isDateDropdownOpen, setIsDateDropdownOpen] = useState(false);
  
  const fileInputRef = useRef(null);
  const inventoryInputRef = useRef(null);

  const processData = (rawData) => {
    const parsedData = rawData.map(row => {
      const keys = Object.keys(row);
      const productKey = keys.find(k => k.toLowerCase().includes('product') || k.toLowerCase().includes('name') || k.toLowerCase().includes('item'));
      const qtyKey = keys.find(k => k.toLowerCase().includes('quantity') || k.toLowerCase().includes('qty') || k.toLowerCase().includes('sold'));
      const priceKey = keys.find(k => k.toLowerCase().includes('price') || k.toLowerCase().includes('amount') || k.toLowerCase().includes('cost'));
      const dateKey = keys.find(k => k.toLowerCase().includes('date') || k.toLowerCase().includes('time'));
      const stockKey = keys.find(k => k.toLowerCase().includes('stock') || k.toLowerCase().includes('inventory'));

      return {
        'Product Name': productKey ? row[productKey] : 'Unknown Product',
        'Quantity Sold': qtyKey ? Number(row[qtyKey]) : 0,
        'Price': priceKey ? Number(row[priceKey]) : 0,
        'Date': (dateKey && row[dateKey]) ? new Date(row[dateKey]).toISOString().split('T')[0] : 'Unknown Date',
        'Stock': stockKey ? Number(row[stockKey]) : Math.floor(Math.random() * 500) + 100
      };
    }).filter(row => row['Quantity Sold'] > 0);
    
    setData(parsedData);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) parseFile(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const parseFile = (file) => {
    const fileExtension = file.name.split('.').pop().toLowerCase();
    if (fileExtension === 'csv') {
      Papa.parse(file, { header: true, dynamicTyping: true, skipEmptyLines: true, complete: (res) => processData(res.data) });
    } else if (fileExtension === 'xlsx' || fileExtension === 'xls') {
      const reader = new FileReader();
      reader.onload = (e) => {
        const d = new Uint8Array(e.target.result);
        const wb = XLSX.read(d, { type: 'array' });
        processData(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]));
      };
      reader.readAsArrayBuffer(file);
    } else {
      alert("Please upload CSV or Excel");
    }
  };

  const handleInventoryUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const fileExtension = file.name.split('.').pop().toLowerCase();
    
    const processInventoryData = (rawData) => {
      const newMap = { ...inventoryMap };
      let updatedCount = 0;
      
      rawData.forEach(row => {
        const keys = Object.keys(row);
        const productKey = keys.find(k => k.toLowerCase().includes('product') || k.toLowerCase().includes('name') || k.toLowerCase().includes('item'));
        const stockKey = keys.find(k => k.toLowerCase().includes('stock') || k.toLowerCase().includes('inventory') || k.toLowerCase().includes('qty') || k.toLowerCase().includes('quantity'));
        
        if (productKey && stockKey && row[productKey]) {
          newMap[row[productKey]] = Number(row[stockKey]) || 0;
          updatedCount++;
        }
      });
      
      setInventoryMap(newMap);
      alert(`Successfully processed ${updatedCount} products from bulk inventory!`);
    };

    if (fileExtension === 'csv') {
      Papa.parse(file, { header: true, dynamicTyping: true, skipEmptyLines: true, complete: (res) => processInventoryData(res.data) });
    } else if (fileExtension === 'xlsx' || fileExtension === 'xls') {
      const reader = new FileReader();
      reader.onload = (e) => {
        const d = new Uint8Array(e.target.result);
        const wb = XLSX.read(d, { type: 'array' });
        processInventoryData(XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]));
      };
      reader.readAsArrayBuffer(file);
    }
    
    if (inventoryInputRef.current) inventoryInputRef.current.value = "";
  };

  const handleDragOver = (e) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = () => setIsDragging(false);
  const handleDrop = (e) => { e.preventDefault(); setIsDragging(false); if (e.dataTransfer.files[0]) parseFile(e.dataTransfer.files[0]); };

  const loadMockData = () => {
    const today = new Date();
    const formatDate = (daysAgo) => {
      const d = new Date(today);
      d.setDate(d.getDate() - daysAgo);
      return d.toISOString().split('T')[0];
    };

    processData([
      {"Product Name": "Sky Shot 500", "Quantity Sold": 20, "Date": formatDate(2), "Price": 1200, "Stock": 150},
      {"Product Name": "Rocket Pack", "Quantity Sold": 50, "Date": formatDate(5), "Price": 300, "Stock": 80},
      {"Product Name": "Sky Shot 500", "Quantity Sold": 40, "Date": formatDate(10), "Price": 1200, "Stock": 110},
      {"Product Name": "Rocket Pack", "Quantity Sold": 120, "Date": formatDate(15), "Price": 300, "Stock": 40},
      {"Product Name": "Flower Pots", "Quantity Sold": 300, "Date": formatDate(45), "Price": 150, "Stock": 500},
      {"Product Name": "Sparklers Box", "Quantity Sold": 500, "Date": formatDate(80), "Price": 50, "Stock": 1000},
    ]);
  };

  // --- Filtering Logic ---
  const validDates = data.map(d => new Date(d.Date).getTime()).filter(t => !isNaN(t));
  const maxDate = validDates.length > 0 ? new Date(Math.max(...validDates)) : new Date();

  const filteredData = data.filter(item => {
    if (dateRange === 'all') return true;
    if (!item.Date || item.Date === 'Unknown Date') return false;
    
    const itemDate = new Date(item.Date);
    const diffTime = maxDate - itemDate;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return diffDays <= dateRange;
  });

  // --- Calculations ---
  const totalSales = filteredData.reduce((sum, item) => sum + (item['Quantity Sold'] * item['Price']), 0);
  const totalTransactions = filteredData.length; 
  const totalUnits = filteredData.reduce((sum, item) => sum + item['Quantity Sold'], 0);
  const basketSize = totalTransactions > 0 ? totalSales / totalTransactions : 0;
  const netProfit = totalSales * 0.35; 
  const itemsPerBasket = totalTransactions > 0 ? (totalUnits / totalTransactions).toFixed(1) : "0";
  
  const footfall = Math.floor(totalTransactions * 2.8);
  const conversionRate = footfall > 0 ? ((totalTransactions / footfall) * 100).toFixed(1) : "0";

  const datesMap = filteredData.reduce((acc, item) => {
    if (!item.Date || item.Date === 'Unknown Date') return acc;
    if (!acc[item.Date]) acc[item.Date] = { Date: item.Date, Sales: 0, Units: 0, Profit: 0 };
    acc[item.Date].Sales += item['Quantity Sold'] * item['Price'];
    acc[item.Date].Units += item['Quantity Sold'];
    acc[item.Date].Profit += (item['Quantity Sold'] * item['Price']) * 0.35;
    return acc;
  }, {});
  const trendData = Object.values(datesMap).sort((a, b) => new Date(a.Date) - new Date(b.Date));

  const uniqueDates = new Set(filteredData.map(d => d.Date).filter(d => d !== 'Unknown Date')).size || 1;
  const productMap = filteredData.reduce((acc, item) => {
    const name = item['Product Name'];
    if (!acc[name]) {
      // Prioritize explicit bulk inventory upload over the POS guessed stock
      const actualStock = inventoryMap[name] !== undefined ? inventoryMap[name] : (item.Stock || 0);
      acc[name] = { name, sold: 0, revenue: 0, stock: actualStock };
    }
    acc[name].sold += item['Quantity Sold'];
    acc[name].revenue += item['Quantity Sold'] * item['Price'];
    return acc;
  }, {});

  const plannerData = Object.values(productMap).map(p => {
    const velocity = +(p.sold / uniqueDates).toFixed(2);
    const daysLeft = velocity > 0 ? Math.floor(p.stock / velocity) : 999;
    
    let status = "Healthy";
    let badge = styles.badgeGood;
    if (daysLeft < 7) { status = "Critical"; badge = styles.badgeCritical; }
    else if (daysLeft < 14) { status = "Reorder Soon"; badge = styles.badgeWarning; }

    return { ...p, velocity, daysLeft, status, badge };
  }).sort((a, b) => a.daysLeft - b.daysLeft);

  const renderSparkline = (dataKey, color) => (
    <div className={styles.sparklineContainer}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={trendData}>
          <defs>
            <linearGradient id={`color${dataKey}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.3}/>
              <stop offset="95%" stopColor={color} stopOpacity={0}/>
            </linearGradient>
          </defs>
          <Area type="monotone" dataKey={dataKey} stroke={color} fillOpacity={1} fill={`url(#color${dataKey})`} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );

  const renderWidget = (title, value, prefix = "", suffix = "", dataKey = "Sales", color = "var(--tw-accent)", trend = 12) => (
    <div className={styles.widget}>
      <div className={styles.widgetHeader}>
        <span className={styles.widgetTitle}>{title} <Info size={12} className="inline ml-1 opacity-50" /></span>
      </div>
      <div className={styles.widgetMain}>
        <div>
          <div className={styles.widgetValue}>{prefix}{value}{suffix}</div>
          <div className={`${styles.widgetTrend} ${trend >= 0 ? styles.trendPos : styles.trendNeg}`}>
            {trend >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
            {Math.abs(trend)}%
          </div>
        </div>
        {renderSparkline(dataKey, color)}
      </div>
    </div>
  );

  return (
    <div className={layoutStyles.layout}>
      {/* Sidebar */}
      <aside className={layoutStyles.sidebar}>
        <div className={layoutStyles.logoContainer}>
          <div className={layoutStyles.logo}>
            <div className={layoutStyles.logoIcon}>
              <Sparkles size={18} />
            </div>
            Nimbalkar Retail
          </div>
        </div>
        
        <nav className={layoutStyles.nav}>
          <div className={layoutStyles.navSection}>Store Analytics</div>
          <div 
            className={`${layoutStyles.navItem} ${activeTab === 'summary' ? layoutStyles.active : ''}`}
            onClick={() => setActiveTab('summary')}
          >
            <LayoutDashboard size={18} /> POS Summary
          </div>
          <div className={layoutStyles.navItem} onClick={() => alert("Requires footfall sensor/camera integration.")}>
            <PieChart size={18} /> Foot Traffic
          </div>
          <div className={layoutStyles.navItem} onClick={() => alert("Requires Loyalty Card POS integration.")}>
            <Users size={18} /> Loyalty Program
          </div>
          
          <div className={layoutStyles.navSection}>Inventory & Promos</div>
          <div 
            className={`${layoutStyles.navItem} ${activeTab === 'planner' ? layoutStyles.active : ''}`}
            onClick={() => setActiveTab('planner')}
          >
            <PackageSearch size={18} /> Demand Planner
          </div>
          <div className={layoutStyles.navItem} onClick={() => alert("Local Promotions tracking requires flyer/discount code data.")}>
            <BarChart2 size={18} /> Local Promotions
          </div>

          <div className={layoutStyles.navSection}>System</div>
          <div 
            className={`${layoutStyles.navItem} ${activeTab === 'settings' ? layoutStyles.active : ''}`}
            onClick={() => setActiveTab('settings')}
          >
            <Settings size={18} /> Store Settings
          </div>
        </nav>
      </aside>

      {/* Main Content Area */}
      <main className={layoutStyles.main}>
        <header className={layoutStyles.header}>
          <div className={layoutStyles.headerLeft}>
            <div className={layoutStyles.storeSelector}>
              Nimbalkar Physical Store
              <ChevronDown size={14} className="text-gray-400" />
            </div>
          </div>
          <div style={{ position: 'relative' }}>
            <div 
              className={layoutStyles.dateSelector}
              onClick={() => setIsDateDropdownOpen(!isDateDropdownOpen)}
            >
              <Calendar size={14} className="text-gray-400" />
              {dateRange === 'all' ? 'All Time' : `Last ${dateRange} Days`}
              <ChevronDown size={14} className="text-gray-400" />
            </div>

            {isDateDropdownOpen && (
              <div style={{ 
                position: 'absolute', top: '100%', right: 0, marginTop: '8px', 
                background: 'var(--tw-card)', border: '1px solid var(--tw-border)', 
                borderRadius: '8px', zIndex: 100, width: '160px', overflow: 'hidden',
                boxShadow: '0 10px 25px rgba(0,0,0,0.5)'
              }}>
                <div onClick={() => { setDateRange(7); setIsDateDropdownOpen(false); }} className={styles.dropdownItem} style={{ padding: '10px 16px', cursor: 'pointer', fontSize: '13px', borderBottom: '1px solid var(--tw-border)' }}>Last 7 Days</div>
                <div onClick={() => { setDateRange(30); setIsDateDropdownOpen(false); }} className={styles.dropdownItem} style={{ padding: '10px 16px', cursor: 'pointer', fontSize: '13px', borderBottom: '1px solid var(--tw-border)' }}>Last 30 Days</div>
                <div onClick={() => { setDateRange(90); setIsDateDropdownOpen(false); }} className={styles.dropdownItem} style={{ padding: '10px 16px', cursor: 'pointer', fontSize: '13px', borderBottom: '1px solid var(--tw-border)' }}>Last 90 Days</div>
                <div onClick={() => { setDateRange('all'); setIsDateDropdownOpen(false); }} className={styles.dropdownItem} style={{ padding: '10px 16px', cursor: 'pointer', fontSize: '13px' }}>All Time</div>
              </div>
            )}
          </div>
        </header>
        
        <div className={layoutStyles.content}>
          {data.length === 0 ? (
            <div className={styles.pageContainer}>
              <div 
                className={styles.uploadContainer}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <UploadCloud size={48} className={styles.uploadIcon} />
                <h2 className={styles.uploadTitle}>Connect Point of Sale Data</h2>
                <p className={styles.uploadDesc}>Upload your POS export (.csv or .xlsx) to populate your store's dashboard.</p>
                <input type="file" accept=".csv, .xlsx, .xls" style={{ display: 'none' }} ref={fileInputRef} onChange={handleFileUpload} />
                <button className={styles.mockBtn} onClick={(e) => { e.stopPropagation(); loadMockData(); }}>Or load demo store data</button>
              </div>
            </div>
          ) : (
            <div className={styles.pageContainer}>
              {activeTab === 'summary' && (
                <>
                  <div className={styles.gridSummary}>
                    {renderWidget("Est. Net Profit", netProfit.toLocaleString(undefined, {maximumFractionDigits:0}), "₹", "", "Profit", "var(--tw-green)", 15.2)}
                    {renderWidget("Register Sales", totalSales.toLocaleString(undefined, {maximumFractionDigits:0}), "₹", "", "Sales", "var(--tw-accent)", 8.4)}
                    {renderWidget("Avg Basket Size", basketSize.toLocaleString(undefined, {maximumFractionDigits:0}), "₹", "", "Sales", "var(--tw-indigo)", 3.2)}
                    {renderWidget("Items / Basket", itemsPerBasket, "", "", "Units", "var(--tw-accent)", 1.5)}
                    {renderWidget("Transactions", totalTransactions.toLocaleString(), "", "", "Units", "var(--tw-accent)", 12.0)}
                    {renderWidget("Est. Footfall", footfall.toLocaleString(), "", "", "Units", "var(--tw-indigo)", 8.5)}
                    {renderWidget("Units Sold", totalUnits.toLocaleString(), "", "", "Units", "var(--tw-indigo)", 14.5)}
                    {renderWidget("Walk-in Conversion", conversionRate, "", "%", "Units", "var(--tw-green)", 0.5)}
                  </div>

                  <div className={styles.chartSection}>
                    <div className={styles.chartHeader}>Sales & Profit Trajectory</div>
                    <div style={{ height: 300 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={trendData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                          <XAxis dataKey="Date" stroke="#888" fontSize={12} tickLine={false} axisLine={false} />
                          <YAxis stroke="#888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(val) => `₹${val/1000}k`} />
                          <Tooltip contentStyle={{ backgroundColor: '#161616', border: '1px solid #333', borderRadius: '8px' }} itemStyle={{ color: '#fff' }} />
                          <Line type="monotone" dataKey="Sales" stroke="var(--tw-accent)" strokeWidth={2} dot={false} activeDot={{ r: 6 }} />
                          <Line type="monotone" dataKey="Profit" stroke="var(--tw-green)" strokeWidth={2} dot={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </>
              )}

              {activeTab === 'planner' && (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                    <h2 style={{ fontSize: '20px', fontWeight: 600 }}>Demand & Inventory Forecasting</h2>
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                      {Object.keys(inventoryMap).length > 0 && (
                        <span style={{ fontSize: '12px', color: 'var(--tw-green)', fontWeight: 500, padding: '4px 8px', background: 'rgba(52, 211, 153, 0.1)', borderRadius: '4px' }}>
                          Using Bulk Inventory
                        </span>
                      )}
                      <input type="file" accept=".csv, .xlsx, .xls" style={{ display: 'none' }} ref={inventoryInputRef} onChange={handleInventoryUpload} />
                      <button 
                        className={styles.mockBtn} 
                        onClick={() => inventoryInputRef.current?.click()}
                        style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                      >
                        <Database size={16} /> Upload Bulk Inventory File
                      </button>
                    </div>
                  </div>

                  <div className={styles.gridSummary} style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
                    {renderWidget("Est. Inventory Value", (totalUnits * 200).toLocaleString(), "₹", "", "Sales", "var(--tw-accent)", 0)}
                    {renderWidget("Avg Stock Cover", "24", "", " Days", "Units", "var(--tw-green)", -5)}
                    {renderWidget("Critical SKUs", plannerData.filter(p => p.daysLeft < 7).length, "", "", "Units", "var(--tw-red)", 10)}
                  </div>
                  
                  <div className={styles.tableContainer}>
                    <table className={styles.table}>
                      <thead>
                        <tr>
                          <th>Product</th>
                          <th>Current Stock</th>
                          <th>Velocity (Per Day)</th>
                          <th>Est. Days Left</th>
                          <th>Status</th>
                          <th>Reorder Quantity</th>
                        </tr>
                      </thead>
                      <tbody>
                        {plannerData.map((p, i) => (
                          <tr key={i}>
                            <td style={{ fontWeight: 500 }}>{p.name}</td>
                            <td>{p.stock.toLocaleString()}</td>
                            <td>{p.velocity} units</td>
                            <td style={{ color: p.daysLeft < 7 ? 'var(--tw-red)' : 'inherit' }}>{p.daysLeft === 999 ? '∞' : p.daysLeft} days</td>
                            <td><span className={`${styles.badge} ${p.badge}`}>{p.status}</span></td>
                            <td>{p.velocity > 0 ? Math.ceil(p.velocity * 30).toLocaleString() : 0} (30 days)</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              {activeTab === 'settings' && (
                <div className={styles.chartSection}>
                  <div className={styles.chartHeader}>Store Settings</div>
                  <div style={{ color: "var(--tw-text-muted)" }}>
                    <p style={{ marginBottom: "16px" }}>Manage your Nimbalkar Physical Store connections here.</p>
                    <button 
                      className={styles.mockBtn} 
                      onClick={() => { setData([]); setInventoryMap({}); }}
                      style={{ borderColor: "var(--tw-red)", color: "var(--tw-red)", backgroundColor: "rgba(239, 68, 68, 0.1)" }}
                    >
                      Disconnect Point of Sale Data
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
