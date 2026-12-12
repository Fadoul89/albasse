import React from 'react';
import { Lock, CheckCircle, Truck } from 'lucide-react';

export default function TrustBadges() {
  return (
    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 py-8 px-4 rounded-lg border border-blue-100">
      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Security Badge */}
        <div className="flex flex-col items-center text-center">
          <Lock className="w-12 h-12 text-blue-600 mb-3" />
          <h3 className="font-bold text-gray-900 mb-1">Paiement Sécurisé</h3>
          <p className="text-sm text-gray-600">Chiffrement SSL 256-bit</p>
          <p className="text-xs text-gray-500 mt-1">Protection 100% garantie</p>
        </div>

        {/* Verified Badge */}
        <div className="flex flex-col items-center text-center">
          <CheckCircle className="w-12 h-12 text-green-600 mb-3" />
          <h3 className="font-bold text-gray-900 mb-1">Vendeur Vérifié</h3>
          <p className="text-sm text-gray-600">Certifié depuis 2024</p>
          <p className="text-xs text-gray-500 mt-1">+5000 clients satisfaits</p>
        </div>

        {/* Shipping Badge */}
        <div className="flex flex-col items-center text-center">
          <Truck className="w-12 h-12 text-orange-600 mb-3" />
          <h3 className="font-bold text-gray-900 mb-1">Livraison Rapide</h3>
          <p className="text-sm text-gray-600">24-48h à N'Djamena</p>
          <p className="text-xs text-gray-500 mt-1">Suivi en temps réel</p>
        </div>
      </div>

      {/* Additional Trust Signals */}
      <div className="mt-8 pt-8 border-t border-blue-200 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
        <div>
          <p className="text-2xl font-bold text-blue-600">100%</p>
          <p className="text-xs text-gray-600">Authentique</p>
        </div>
        <div>
          <p className="text-2xl font-bold text-green-600">24/7</p>
          <p className="text-xs text-gray-600">Support Client</p>
        </div>
        <div>
          <p className="text-2xl font-bold text-purple-600">30j</p>
          <p className="text-xs text-gray-600">Retour Gratuit</p>
        </div>
        <div>
          <p className="text-2xl font-bold text-orange-600">+10K</p>
          <p className="text-xs text-gray-600">Articles</p>
        </div>
      </div>
    </div>
  );
}
