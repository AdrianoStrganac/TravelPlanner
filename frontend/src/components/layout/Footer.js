import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="app-footer">
      <div className="footer-content">
        <div className="footer-col">
          <div className="footer-logo">✈️ Travel Planner</div>
          <p className="footer-tagline">
            Planiraj, prati i uživaj u svakom putovanju.
            Sve tvoje avanture na jednom mjestu.
          </p>
          <div className="footer-socials">
            <a href="#" className="footer-social" onClick={(e) => e.preventDefault()} title="Facebook">📘</a>
            <a href="#" className="footer-social" onClick={(e) => e.preventDefault()} title="Instagram">📷</a>
            <a href="#" className="footer-social" onClick={(e) => e.preventDefault()} title="Twitter">🐦</a>
            <a href="#" className="footer-social" onClick={(e) => e.preventDefault()} title="LinkedIn">💼</a>
            <a href="#" className="footer-social" onClick={(e) => e.preventDefault()} title="YouTube">📺</a>
          </div>
        </div>

        <div className="footer-col">
          <div className="footer-col-title">Aplikacija</div>
          <Link to="/home" className="footer-link">Početna</Link>
          <Link to="/dashboard" className="footer-link">Moja putovanja</Link>
          <Link to="/statistike" className="footer-link">Statistike</Link>
        </div>

        <div className="footer-col">
          <div className="footer-col-title">Podrška</div>
          <a href="#" className="footer-link" onClick={(e) => e.preventDefault()}>Često pitanja</a>
          <a href="#" className="footer-link" onClick={(e) => e.preventDefault()}>Kontakt</a>
          <a href="#" className="footer-link" onClick={(e) => e.preventDefault()}>Vodič za korištenje</a>
        </div>

        <div className="footer-col">
          <div className="footer-col-title">Pravno</div>
          <a href="#" className="footer-link" onClick={(e) => e.preventDefault()}>Uvjeti korištenja</a>
          <a href="#" className="footer-link" onClick={(e) => e.preventDefault()}>Politika privatnosti</a>
          <a href="#" className="footer-link" onClick={(e) => e.preventDefault()}>Kolačići</a>
        </div>
      </div>

      <div className="footer-bottom">
        <div>© {year} Travel Planner. Sva prava pridržana.</div>
        <div className="footer-bottom-meta">Made with 💚 in Hrvatska</div>
      </div>
    </footer>
  );
}