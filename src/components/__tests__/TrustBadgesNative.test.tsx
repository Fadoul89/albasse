import React from 'react';
import { render } from '@testing-library/react-native';
import { TrustBadges } from '../TrustBadgesNative';

describe('TrustBadges Component', () => {
  it('renders without crashing', () => {
    const { getByText } = render(<TrustBadges />);
    expect(getByText).toBeDefined();
  });

  it('displays all trust signals', () => {
    const { getByText } = render(<TrustBadges />);

    // Main badges
    expect(getByText('Paiement Sécurisé')).toBeDefined();
    expect(getByText('Vendeur Vérifié')).toBeDefined();
    expect(getByText('Livraison Rapide')).toBeDefined();

    // Additional signals
    expect(getByText('100%')).toBeDefined();
    expect(getByText('24/7')).toBeDefined();
    expect(getByText('30j')).toBeDefined();
  });

  it('shows correct SSL message', () => {
    const { getByText } = render(<TrustBadges />);
    expect(getByText('Chiffrement SSL 256-bit')).toBeDefined();
  });

  it('shows correct delivery timeframe', () => {
    const { getByText } = render(<TrustBadges />);
    expect(getByText('24-48h N'Djamena')).toBeDefined();
  });

  it('shows correct return policy', () => {
    const { getByText } = render(<TrustBadges />);
    expect(getByText('Retour Gratuit')).toBeDefined();
  });
});
