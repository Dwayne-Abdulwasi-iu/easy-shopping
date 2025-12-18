"use client"

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Menu, X, ShoppingBag, Home, Package, ShoppingCart, User, LogIn, UserPlus } from 'lucide-react'

interface MobileNavProps {
  user?: any;
  onLogout?: () => void;
  isOpen?: boolean;
  onClose?: () => void;
}

export default function MobileNav({ user, onLogout, isOpen, onClose }: MobileNavProps) {
  const [internalOpen, setInternalOpen] = useState(false)
  
  // Use external control if provided, otherwise use internal state
  const open = isOpen !== undefined ? isOpen : internalOpen
  const setOpen = onClose ? (val: boolean) => !val && onClose() : setInternalOpen

  const closeMenu = () => {
    if (onClose) {
      onClose()
    } else {
      setInternalOpen(false)
    }
  }

  return (
    <div className="mobile-nav-wrapper">
      {/* Only show menu button if not externally controlled */}
      {isOpen === undefined && (
        <button
          onClick={() => setInternalOpen(!internalOpen)}
          aria-label="Toggle menu"
          className="mobile-menu-btn"
        >
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      )}

      {/* Overlay */}
      {open && <div className="mobile-nav-overlay" onClick={closeMenu}></div>}

      {/* Slide-out Menu */}
      <div className={`mobile-nav-drawer ${open ? 'open' : ''}`}>
        <div className="mobile-nav-header">
          <div className="mobile-nav-brand">
            <ShoppingBag size={24} />
            <span>Easy Shopping</span>
          </div>
          <button onClick={closeMenu} className="mobile-close-btn" aria-label="Close menu">
            <X size={24} />
          </button>
        </div>

        <nav className="mobile-nav-links">
          <Link href="/" onClick={closeMenu} className="mobile-nav-link">
            <Home size={20} />
            <span>Home</span>
          </Link>
          <Link href="/products" onClick={closeMenu} className="mobile-nav-link">
            <Package size={20} />
            <span>Products</span>
          </Link>
          <Link href="/checkout" onClick={closeMenu} className="mobile-nav-link">
            <ShoppingCart size={20} />
            <span>Cart</span>
          </Link>
          
          {user ? (
            <>
              <Link href="/dashboard" onClick={closeMenu} className="mobile-nav-link">
                <User size={20} />
                <span>Profile</span>
              </Link>
              <button onClick={() => { onLogout?.(); closeMenu(); }} className="mobile-nav-link mobile-nav-logout">
                <LogIn size={20} />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link href="/login" onClick={closeMenu} className="mobile-nav-link">
                <LogIn size={20} />
                <span>Login</span>
              </Link>
              <Link href="/register" onClick={closeMenu} className="mobile-nav-link mobile-nav-signup">
                <UserPlus size={20} />
                <span>Sign Up</span>
              </Link>
            </>
          )}
        </nav>
      </div>
    </div>
  )
}
