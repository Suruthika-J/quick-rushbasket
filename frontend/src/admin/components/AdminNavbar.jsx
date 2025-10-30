// frontend/src/admin/components/AdminNavbar.jsx
import React, { useState, useRef, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { FiPackage, FiPlusCircle, FiShoppingBag, FiX, FiMenu, FiLogOut, FiUser, FiTruck, FiRotateCcw } from 'react-icons/fi';
import { adminNavbarStyles as styles } from '../assets/adminStyles';

const AdminNavbar = ({ onLogout, adminUser }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAdminDropdownOpen, setIsAdminDropdownOpen] = useState(false);
  const adminDropdownRef = useRef(null);

  const toggleMobileMenu = () => setIsMobileMenuOpen(!isMobileMenuOpen);
  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  const handleLogout = () => {
    onLogout();
  };
  
  // Effect to close the dropdown when clicking outside of it
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (adminDropdownRef.current && !adminDropdownRef.current.contains(event.target)) {
        setIsAdminDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);


  return (
    <nav className={styles.nav}>
      <div className={styles.container}>
        <div className={styles.mainFlex}>
          {/* Logo */}
          <div className={styles.logoContainer}>
            <div className={styles.logoIconContainer}>
              <FiPackage className={styles.logoIcon} />
            </div>
            <h1 className={styles.logoText}>
              <span className={styles.logoAccent}>Fresh Basket</span> Admin
            </h1>
          </div>

          {/* Desktop Navigation Links */}
          <div className={styles.desktopNavLinks}>
            <NavLink to="/admin/add-item" className={styles.navLink}>
              <FiPlusCircle className="mr-2" />
              Add Products
            </NavLink>
            
            <NavLink to="/admin/list-items" className={styles.navLink}>
              <FiPackage className="mr-2" />
              List Items
            </NavLink>
            
            <NavLink to="/admin/orders" className={styles.navLink}>
              <FiShoppingBag className="mr-2" />
              Orders
            </NavLink>

            <NavLink to="/admin/agents" className={styles.navLink}>
              <FiTruck className="mr-2" />
              Delivery Agents
            </NavLink>

            <NavLink to="/admin/returns" className={styles.navLink}>
              <FiRotateCcw className="mr-2" />
              Returns
            </NavLink>

            {/* Admin Info Dropdown */}
            {adminUser && (
              <div className="relative mr-4" ref={adminDropdownRef}>
                {/* Dropdown Trigger Button */}
                <button
                  onClick={() => setIsAdminDropdownOpen(!isAdminDropdownOpen)}
                  className="flex items-center px-3 py-2 text-left text-gray-700 bg-white hover:bg-gray-50 rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 border border-gray-300"
                >
                  <FiUser className="mr-2 text-emerald-600" />
                  <span className="text-sm font-medium">{adminUser.name || 'Admin User'}</span>
                </button>

                {/* Dropdown Menu */}
                {isAdminDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white rounded-md shadow-xl py-2 z-50 border border-gray-200">
                    <div className="px-4 py-2 border-b border-gray-100">
                      
                      <div className="font-semibold text-gray-800">{adminUser.name}</div>

                      <p className="text-xs text-gray-500">{adminUser.email}</p>
                    </div>
                    <div className="px-4 py-3">
                      <p className="text-sm text-gray-700">
                        Welcome to the admin dashboard.
                      </p>
                    </div>
                    <div className="px-4 py-2 border-t border-gray-100 mt-1">
                      <a href={`mailto:${adminUser.email}`} className="text-sm text-emerald-600 hover:underline">
                        Contact Support
                      </a>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Desktop Logout Button */}
            <button 
              onClick={handleLogout}
              className="flex items-center px-3 py-2 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-md transition-colors duration-200 font-medium"
            >
              <FiLogOut className="mr-2" />
              Logout
            </button>
          </div>

          {/* Mobile Menu Button */}
          <div className={styles.mobileMenuButton}>
            <button onClick={toggleMobileMenu} className={styles.menuButton}>
              {isMobileMenuOpen ? <FiX className="h-6 w-6" /> : <FiMenu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <div className={`${styles.mobileMenuContainer} ${isMobileMenuOpen ? 'block' : 'hidden'}`}>
        <div className={styles.mobileMenuInner}>
          {adminUser && (
            <div className="flex items-center px-4 py-3 text-gray-700 bg-gray-50 border-b border-gray-200 mb-2">
              <FiUser className="mr-3 ml-1 text-emerald-600" size={20} />
              <div>
                <div className="font-medium">{adminUser.name}</div>
                <div className="text-sm text-gray-500">{adminUser.email}</div>
              </div>
            </div>
          )}
          <NavLink to="/admin/add-item" onClick={closeMobileMenu} className={styles.mobileNavLink}>
            <FiPlusCircle className="mr-3 ml-1" size={20} /> Add Products
          </NavLink>
          <NavLink to="/admin/list-items" onClick={closeMobileMenu} className={styles.mobileNavLink}>
            <FiPackage className="mr-3 ml-1" size={20} /> List Items
          </NavLink>
          <NavLink to="/admin/orders" onClick={closeMobileMenu} className={styles.mobileNavLink}>
            <FiShoppingBag className="mr-3 ml-1" size={20} /> Orders
          </NavLink>
          <NavLink to="/admin/agents" onClick={closeMobileMenu} className={styles.mobileNavLink}>
            <FiTruck className="mr-3 ml-1" size={20} /> Delivery Agents
          </NavLink>
          <NavLink to="/admin/returns" onClick={closeMobileMenu} className={styles.mobileNavLink}>
            <FiRotateCcw className="mr-3 ml-1" size={20} /> Returns
          </NavLink>
          <button onClick={() => { closeMobileMenu(); handleLogout(); }} className="flex items-center w-full px-4 py-3 text-red-600 hover:text-red-800 hover:bg-red-50 transition-colors duration-200 font-medium border-t border-gray-200 mt-2">
            <FiLogOut className="mr-3 ml-1" size={20} /> Logout
          </button>
        </div>
      </div>
    </nav>
  );
};

export default AdminNavbar;