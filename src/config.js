// Fichier unique de personnalisation rapide pour vos futurs clients restaurateurs
export const SITE_CONFIG = {
  brandName: "L'AUREA",
  tagline: 'Haute Gastronomie & Émotion',
  city: 'Paris 8e',
  address: '24 Rue du Faubourg Saint-Honoré, 75008 Paris',
  phone: '+33 1 42 68 55 00',
  email: 'reservation@laurea-paris.fr',
  hours: [
    { day: 'Mar – Ven', time: '12:00 – 14:30 · 19:00 – 23:00' },
    { day: 'Samedi', time: '19:00 – 23:30' },
    { day: 'Dim – Lun', time: 'Fermé' },
  ],
  hero: {
    image: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1920&q=85',
    subtitle: 'Étoile du soir · Saison Automne-Hiver',
    titleLine1: 'L’Art de la',
    titleLine2: 'Table Noire',
    ctaPrimary: 'Réserver une table',
    ctaSecondary: 'Explorer la carte',
  },
  chef: {
    name: 'Julien Valmont',
    role: 'Chef Exécutif & Fondateur',
    image: 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&w=1000&q=80',
    story:
      'Formé dans les plus grandes maisons parisiennes et tokyoïtes, le Chef Julien Valmont façonne une cuisine d’instinct où le produit brut dialogue avec le feu, le temps et la précision.',
    stats: [
      { label: 'Années d’excellence', value: 18, suffix: '+' },
      { label: 'Couverts servis / an', value: 42, suffix: 'k' },
      { label: 'Vins rares en cave', value: 650, suffix: '' },
    ],
  },
  gallery: [
    { url: 'https://images.unsplash.com/photo-1550966871-3ed3cdb5ed0c?auto=format&fit=crop&w=1000&q=80', caption: 'La salle principale' },
    { url: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1000&q=80', caption: 'Dressage minute' },
    { url: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1000&q=80', caption: 'Atmosphère feutrée' },
    { url: 'https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=1000&q=80', caption: 'Saint-Jacques de plongée' },
    { url: 'https://images.unsplash.com/photo-1470337458703-46ad1756a187?auto=format&fit=crop&w=1000&q=80', caption: 'Bar à cocktails' },
    { url: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=1000&q=80', caption: 'Maturation 28 jours' },
  ],
  testimonials: [
    {
      name: 'Claire Deschamps',
      role: 'Guide Gastronomique',
      text: 'Une chorégraphie culinaire rare. L’accord entre la lumière tamisée, la précision des cuissons et la fluidité du service frôle la perfection.',
    },
    {
      name: 'Antoine Moreau',
      role: 'Entrepreneur',
      text: 'J’ai réservé pour un dîner décisif. L’expérience digitale autant que la table nous ont immédiatement conquis.',
    },
    {
      name: 'Nadia Benali',
      role: 'Architecte d’intérieur',
      text: 'Le lieu est d’une élégance absolue. Chaque assiette ressemble à une œuvre d’art contemporaine.',
    },
  ],
  agency: {
    name: 'VOTRE STUDIO',
    contactUrl: '#contact',
  },
};