// =========================================================
// YORKIDE — catalog-data.js (Source unique Catégories & Produits)
// =========================================================

// Image provisoire (initiale) pour les sous-catégories sans photo
function imageParDefaut(nom) {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200">' +
    '<rect width="200" height="200" fill="#0f766e"/>' +
    '<text x="100" y="130" font-size="90" text-anchor="middle" fill="#fbbf24">' +
    nom.charAt(0) + '</text></svg>';
  return "data:image/svg+xml," + encodeURIComponent(svg);
}

const YORKIDE_CATEGORIES = [
  {
    id: "cat-tout",
    name: "Tout",
    badge: "",
    subCategories: []
  },
  {
    id: "cat-vedette",
    name: "En vedette",
    badge: "HOT",
    subCategories: [
      { id: "sub-v1", name: "Baskets, Chaussures de ville, Sandales & Bottes", img: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=200" },
      { id: "sub-v2", name: "Parfums Mixtes, Huiles parfumées & Coffrets", img: "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=200" },
      { id: "sub-v3", name: "Vêtements de Sport & Maillots", img: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=200" }
    ]
  },
  {
    id: "mode-homme",
    name: "Mode Homme",
    badge: "",
    subCategories: [
      { id: "hm-tshirts-polos", name: "T-shirts, Polos & Débardeurs", img: imageParDefaut("T-shirts, Polos & Débardeurs") },
      { id: "hm-chemises", name: "Chemises & Surchemises", img: imageParDefaut("Chemises & Surchemises") },
      { id: "hm-pantalons-jeans", name: "Jeans, Pantalons & Chinos", img: imageParDefaut("Jeans, Pantalons & Chinos") },
      { id: "hm-shorts", name: "Shorts & Bermudas", img: imageParDefaut("Shorts & Bermudas") },
      { id: "hm-pulls-vestes", name: "Sweats, Pulls, Vestes & Manteaux", img: imageParDefaut("Sweats, Pulls, Vestes & Manteaux") },
      { id: "hm-costumes", name: "Costumes & Tenues de soirée", img: imageParDefaut("Costumes & Tenues de soirée") },
      { id: "hm-sport", name: "Vêtements de Sport & Maillots", img: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=200" },
      { id: "hm-sous-vetements", name: "Sous-vêtements, Boxers & Chaussettes", img: imageParDefaut("Sous-vêtements, Boxers & Chaussettes") },
      { id: "hm-chaussures", name: "Baskets, Chaussures de ville, Sandales & Bottes", img: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=200" },
      { id: "hm-accessoires", name: "Ceintures, Casquettes, Chapeaux, Cravates & Portefeuilles", img: imageParDefaut("Ceintures, Casquettes, Chapeaux, Cravates & Portefeuilles") },
      { id: "hm-sacs", name: "Sacs à dos, Sacoches & Bananes", img: imageParDefaut("Sacs à dos, Sacoches & Bananes") }
    ]
  },
  {
    id: "mode-femme",
    name: "Mode Femme",
    badge: "",
    subCategories: [
      { id: "fm-tops-tshirts", name: "Tops, T-shirts, Blouses & Chemisiers", img: imageParDefaut("Tops, T-shirts, Blouses & Chemisiers") },
      { id: "fm-robes", name: "Robes (Casual, Soirée, Maxi & Cocktail)", img: imageParDefaut("Robes (Casual, Soirée, Maxi & Cocktail)") },
      { id: "fm-pantalons-jeans", name: "Jeans, Pantalons, Leggings & Combinaisons", img: imageParDefaut("Jeans, Pantalons, Leggings & Combinaisons") },
      { id: "fm-jupes-shorts", name: "Jupes & Shorts", img: imageParDefaut("Jupes & Shorts") },
      { id: "fm-vestes-pulls", name: "Vestes, Blazers, Gilets & Manteaux", img: imageParDefaut("Vestes, Blazers, Gilets & Manteaux") },
      { id: "fm-sport", name: "Vêtements de Sport & Yoga", img: imageParDefaut("Vêtements de Sport & Yoga") },
      { id: "fm-lingerie", name: "Lingerie, Sous-vêtements, Pyjamas & Maillots de bain", img: imageParDefaut("Lingerie, Sous-vêtements, Pyjamas & Maillots de bain") },
      { id: "fm-chaussures", name: "Baskets, Talons, Sandales, Ballerines & Bottes", img: "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=200" },
      { id: "fm-sacs", name: "Sacs à main, Pochettes, Sacs à dos & Portefeuilles", img: imageParDefaut("Sacs à main, Pochettes, Sacs à dos & Portefeuilles") },
      { id: "fm-accessoires", name: "Ceintures, Foulards, Chapeaux, Lunettes & Pinces", img: imageParDefaut("Ceintures, Foulards, Chapeaux, Lunettes & Pinces") }
    ]
  },
  {
    id: "bijoux-montres",
    name: "Bijoux & Montres",
    badge: "",
    subCategories: [
      { id: "bm-montres-homme", name: "Montres Homme (Classiques & Sport)", img: "https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=200" },
      { id: "bm-montres-femme", name: "Montres Femme (Classiques & Mode)", img: imageParDefaut("Montres Femme (Classiques & Mode)") },
      { id: "bm-montres-connectees", name: "Montres Connectées & Bracelets intelligents", img: imageParDefaut("Montres Connectées & Bracelets intelligents") },
      { id: "bm-bracelets", name: "Bracelets & Joncs (Homme & Femme)", img: imageParDefaut("Bracelets & Joncs (Homme & Femme)") },
      { id: "bm-colliers-chaines", name: "Colliers, Chaînes & Pendentifs", img: imageParDefaut("Colliers, Chaînes & Pendentifs") },
      { id: "bm-bagues", name: "Bagues, Alliances & Chevalières", img: imageParDefaut("Bagues, Alliances & Chevalières") },
      { id: "bm-boucles", name: "Boucles d'oreilles & Piercings", img: imageParDefaut("Boucles d'oreilles & Piercings") },
      { id: "bm-parures", name: "Parures & Coffrets Bijoux", img: imageParDefaut("Parures & Coffrets Bijoux") },
      { id: "bm-accessoires-montres", name: "Bracelets de rechange, Boîtes & Outils horlogerie", img: imageParDefaut("Bracelets de rechange, Boîtes & Outils horlogerie") }
    ]
  },
  {
    id: "electronique-accessoires",
    name: "Électronique & Accessoires",
    badge: "",
    subCategories: [
      { id: "el-telephones", name: "Smartphones & Téléphones portables", img: imageParDefaut("Smartphones & Téléphones portables") },
      { id: "el-laptops-pc", name: "Ordinateurs portables (Laptops) & PC", img: imageParDefaut("Ordinateurs portables (Laptops) & PC") },
      { id: "el-tablettes", name: "Tablettes & Liseuses", img: imageParDefaut("Tablettes & Liseuses") },
      { id: "el-backup-energie", name: "Backups, Powerbanks, Onduleurs (UPS) & Stations solaires", img: imageParDefaut("Backups, Powerbanks, Onduleurs (UPS) & Stations solaires") },
      { id: "el-ecrans-pieces", name: "Écrans de téléphone, Batteries & Pièces détachées", img: imageParDefaut("Écrans de téléphone, Batteries & Pièces détachées") },
      { id: "el-coques-protections", name: "Coques, Pochettes & Protections d'écran (Verre trempé)", img: imageParDefaut("Coques, Pochettes & Protections d'écran (Verre trempé)") },
      { id: "el-chargeurs-cables", name: "Chargeurs, Adaptateurs & Câbles (Détail & Gros)", img: imageParDefaut("Chargeurs, Adaptateurs & Câbles (Détail & Gros)") },
      { id: "el-audio", name: "Écouteurs, Casques Bluetooth & Haut-parleurs", img: imageParDefaut("Écouteurs, Casques Bluetooth & Haut-parleurs") },
      { id: "el-stockage-reseau", name: "Clés USB, Cartes mémoire, Disques durs & Routeurs", img: imageParDefaut("Clés USB, Cartes mémoire, Disques durs & Routeurs") },
      { id: "el-peripheriques-pc", name: "Souris, Claviers, Webcams & Supports Laptop", img: imageParDefaut("Souris, Claviers, Webcams & Supports Laptop") },
      { id: "el-photo-video", name: "Trépieds, Ring Lights, Caméras & Accessoires créateurs", img: imageParDefaut("Trépieds, Ring Lights, Caméras & Accessoires créateurs") }
    ]
  },
  {
    id: "cheveux-perruques",
    name: "Cheveux & Perruques",
    badge: "",
    subCategories: [
      { id: "ch-cheveux-naturels", name: "Cheveux Naturels (Bundles / Mèches brutes)", img: imageParDefaut("Cheveux Naturels (Bundles / Mèches brutes)") },
      { id: "ch-perruques-lace", name: "Perruques (Lace Frontal, Closure, Full Lace & Synthétiques)", img: imageParDefaut("Perruques (Lace Frontal, Closure, Full Lace & Synthétiques)") },
      { id: "ch-extensions-tresses", name: "Extensions, Mèches à tresser, Crochet & Ponytails", img: imageParDefaut("Extensions, Mèches à tresser, Crochet & Ponytails") },
      { id: "ch-permanentes-coloration", name: "Permanentes, Défrisants, Colorations & Décolorants", img: imageParDefaut("Permanentes, Défrisants, Colorations & Décolorants") },
      { id: "ch-soins-lavage", name: "Shampoings, Après-shampoings, Masques & Huiles capillaires", img: imageParDefaut("Shampoings, Après-shampoings, Masques & Huiles capillaires") },
      { id: "ch-coiffage-fixation", name: "Gels, Mousses, Sprays fixants & Colles pour Lace", img: imageParDefaut("Gels, Mousses, Sprays fixants & Colles pour Lace") },
      { id: "ch-appareils-coiffure", name: "Sèche-cheveux, Fers à lisser, Boucleurs & Tondeuses", img: imageParDefaut("Sèche-cheveux, Fers à lisser, Boucleurs & Tondeuses") },
      { id: "ch-accessoires-cheveux", name: "Peignes, Brosses, Bonnets satin, Bigoudis & Têtes à coiffer", img: imageParDefaut("Peignes, Brosses, Bonnets satin, Bigoudis & Têtes à coiffer") }
    ]
  },
  {
    id: "beaute-parfums-hygiene",
    name: "Beauté, Parfums & Hygiène",
    badge: "",
    subCategories: [
      { id: "bp-parfums-homme", name: "Parfums & Eaux de toilette Homme", img: "https://images.unsplash.com/photo-1541643600914-78b084683601?w=200" },
      { id: "bp-parfums-femme", name: "Parfums, Eaux de parfum & Brumes Femme", img: imageParDefaut("Parfums, Eaux de parfum & Brumes Femme") },
      { id: "bp-parfums-mixtes", name: "Parfums Mixtes, Huiles parfumées & Coffrets", img: "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=200" },
      { id: "bp-flacons-vides", name: "Flacons & Bouteilles de parfum vides (Vente en gros)", img: imageParDefaut("Flacons & Bouteilles de parfum vides (Vente en gros)") },
      { id: "bp-hygiene-papier", name: "Papier hygiénique, Serviettes hygiéniques & Lingettes (Gros & Détail)", img: imageParDefaut("Papier hygiénique, Serviettes hygiéniques & Lingettes (Gros & Détail)") },
      { id: "bp-savons-douche", name: "Savons, Gels douche, Gommages & Bains moussants", img: imageParDefaut("Savons, Gels douche, Gommages & Bains moussants") },
      { id: "bp-deodorants", name: "Déodorants, Anti-transpirants & Soins corporels", img: imageParDefaut("Déodorants, Anti-transpirants & Soins corporels") },
      { id: "bp-soins-visage-corps", name: "Crèmes hydratantes, Lotions, Sérums & Protection solaire", img: imageParDefaut("Crèmes hydratantes, Lotions, Sérums & Protection solaire") },
      { id: "bp-maquillage", name: "Maquillage (Teint, Yeux, Lèvres & Pinceaux)", img: imageParDefaut("Maquillage (Teint, Yeux, Lèvres & Pinceaux)") },
      { id: "bp-onglerie", name: "Vernis à ongles, Faux ongles, Gel UV & Accessoires manucure", img: imageParDefaut("Vernis à ongles, Faux ongles, Gel UV & Accessoires manucure") },
      { id: "bp-rasage-epilation", name: "Rasoirs, Mousses à raser, Cires & Épilateurs", img: imageParDefaut("Rasoirs, Mousses à raser, Cires & Épilateurs") },
      { id: "bp-hygiene-buccale", name: "Dentifrices, Brosses à dents & Bains de bouche", img: imageParDefaut("Dentifrices, Brosses à dents & Bains de bouche") }
    ]
  },
  {
    id: "enfants-bebes",
    name: "Enfants & Bébés",
    badge: "",
    subCategories: [
      { id: "eb-biberons-repas", name: "Biberons, Tétines, Vaisselle bébé & Chauffe-biberons", img: imageParDefaut("Biberons, Tétines, Vaisselle bébé & Chauffe-biberons") },
      { id: "eb-couches-hygiene", name: "Couches, Lingettes bébé, Crèmes & Produits de bain", img: imageParDefaut("Couches, Lingettes bébé, Crèmes & Produits de bain") },
      { id: "eb-vetements-bebe", name: "Vêtements Bébé (0-24 mois : Bodies, Pyjamas & Ensembles)", img: imageParDefaut("Vêtements Bébé (0-24 mois : Bodies, Pyjamas & Ensembles)") },
      { id: "eb-vetements-garcon", name: "Vêtements Garçon (T-shirts, Jeans, Shorts & Ensembles)", img: imageParDefaut("Vêtements Garçon (T-shirts, Jeans, Shorts & Ensembles)") },
      { id: "eb-vetements-fille", name: "Vêtements Fille (Robes, Tops, Pantalons & Ensembles)", img: imageParDefaut("Vêtements Fille (Robes, Tops, Pantalons & Ensembles)") },
      { id: "eb-chaussures-enfants", name: "Chaussures, Baskets & Sandales (Bébés, Filles & Garçons)", img: imageParDefaut("Chaussures, Baskets & Sandales (Bébés, Filles & Garçons)") },
      { id: "eb-poussettes-transport", name: "Poussettes, Porte-bébés, Sièges auto & Sacs à langer", img: imageParDefaut("Poussettes, Porte-bébés, Sièges auto & Sacs à langer") },
      { id: "eb-chambre-sommeil", name: "Berceaux, Moustiquaires, Draps bébé & Veilleuses", img: imageParDefaut("Berceaux, Moustiquaires, Draps bébé & Veilleuses") },
      { id: "eb-jouets-eveil", name: "Jouets d'éveil, Peluches, Jeux éducatifs & Fournitures scolaires", img: imageParDefaut("Jouets d'éveil, Peluches, Jeux éducatifs & Fournitures scolaires") }
    ]
  },
  {
    id: "maison-literie",
    name: "Maison & Literie",
    badge: "",
    subCategories: [
      { id: "ml-literie-draps", name: "Draps, Housses de couette, Couvertures & Protège-matelas", img: imageParDefaut("Draps, Housses de couette, Couvertures & Protège-matelas") },
      { id: "ml-oreillers-taies", name: "Oreillers, Traversins & Taies d'oreiller (Fourreaux)", img: imageParDefaut("Oreillers, Traversins & Taies d'oreiller (Foureaux)") },
      { id: "ml-rideaux-textile", name: "Rideaux, Voilages, Tapis & Coussins décoratifs", img: imageParDefaut("Rideaux, Voilages, Tapis & Coussins décoratifs") },
      { id: "ml-salle-de-bain", name: "Serviettes de bain, Peignoirs, Rideaux de douche & Tapis de bain", img: imageParDefaut("Serviettes de bain, Peignoirs, Rideaux de douche & Tapis de bain") },
      { id: "ml-eclairage-led", name: "Rubans LED, Ampoules LED, Lampes & Projecteurs", img: imageParDefaut("Rubans LED, Ampoules LED, Lampes & Projecteurs") },
      { id: "ml-cuisine-table", name: "Ustensiles de cuisine, Vaisselle, Thermos & Boîtes de conservation", img: imageParDefaut("Ustensiles de cuisine, Vaisselle, Thermos & Boîtes de conservation") },
      { id: "ml-electromenager", name: "Petits appareils (Mixeurs, Fer à repasser, Bouilloires, Ventilateurs)", img: imageParDefaut("Petits appareils (Mixeurs, Fer à repasser, Bouilloires, Ventilateurs)") },
      { id: "ml-rangement-entretien", name: "Boîtes de rangement, Cintres, Balais & Produits d'entretien", img: imageParDefaut("Boîtes de rangement, Cintres, Balais & Produits d'entretien") },
      { id: "ml-decoration", name: "Horloges murales, Miroirs, Cadres & Décoration intérieure", img: imageParDefaut("Horloges murales, Miroirs, Cadres & Décoration intérieure") }
    ]
  },
  {
    id: "outils-quincaillerie",
    name: "Outils & Quincaillerie",
    badge: "",
    subCategories: [
      { id: "oq-outils-main", name: "Tournevis, Pinces, Clés, Marteaux & Coffrets à outils", img: imageParDefaut("Tournevis, Pinces, Clés, Marteaux & Coffrets à outils") },
      { id: "oq-outils-electriques", name: "Perceuses, Visseuses, Meuleuses & Fers à souder", img: imageParDefaut("Perceuses, Visseuses, Meuleuses & Fers à souder") },
      { id: "oq-electricite", name: "Rallonges, Multiprises, Interrupteurs, Prises & Ruban isolant", img: imageParDefaut("Rallonges, Multiprises, Interrupteurs, Prises & Ruban isolant") },
      { id: "oq-plomberie", name: "Robinets, Tuyaux, Raccords & Accessoires sanitaires", img: imageParDefaut("Robinets, Tuyaux, Raccords & Accessoires sanitaires") },
      { id: "oq-serrurerie-securite", name: "Cadenas, Serrures, Verrous & Caméras de sécurité", img: imageParDefaut("Cadenas, Serrures, Verrous & Caméras de sécurité") },
      { id: "oq-fixation-colles", name: "Vis, Clous, Chevilles, Rubans adhésifs & Colles fortes", img: imageParDefaut("Vis, Clous, Chevilles, Rubans adhésifs & Colles fortes") },
      { id: "oq-peinture-mesure", name: "Mètres rubans, Niveaux, Pinceaux & Accessoires peinture", img: imageParDefaut("Mètres rubans, Niveaux, Pinceaux & Accessoires peinture") },
      { id: "oq-auto-moto", name: "Outils & Accessoires d'entretien Auto / Moto", img: imageParDefaut("Outils & Accessoires d'entretien Auto / Moto") }
    ]
  }
];

const YORKIDE_PRODUCTS = [
  {
    id: "prd-sandale-01",
    title: "Sandales Confortables Yorkide",
    desc: "Semelle souple et résistante. Dès 4 ou 5 paires, profitez d'un tarif de gros avantageux.",
    category: "Mode Homme",
    subCategory: "Baskets, Chaussures de ville, Sandales & Bottes",
    stock: 10,
    priceUsd: 10.00,
    oldPriceUsd: 14.00,
    img: "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=600",
    gallery: [
      "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=600",
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600"
    ],
    hasVariants: true,
    colors: [
      { name: "Bleu Marine", hex: "#0f172a" },
      { name: "Bleu Ciel", hex: "#38bdf8" },
      { name: "Noir", hex: "#1e293b" }
    ],
    sizes: ["38", "39", "40", "41", "42"],
    formats: [],
    wholesaleThreshold: 4,
    wholesaleTiers: [
      { minQty: 4, label: "4+ pcs", name: "Gros 4+", unitUsd: 8.20, advantage: "Tarif gros actif dès 4 paires" },
      { minQty: 5, label: "5+ pcs", name: "Gros 5+", unitUsd: 7.50, advantage: "Avantage renforcé dès 5 paires" },
      { minQty: 10, label: "10+ pcs", name: "Gros 10+", unitUsd: 6.50, advantage: "Meilleur tarif gros dès 10 paires" }
    ]
  },
  {
    id: "prd-parfum-02",
    title: "Parfum Signature Yorkide 100ml",
    desc: "Fragrance longue tenue. Réduction spéciale appliquée automatiquement dès 3 parfums achetés.",
    category: "Beauté, Parfums & Hygiène",
    subCategory: "Parfums Mixtes, Huiles parfumées & Coffrets",
    stock: 10,
    priceUsd: 15.00,
    oldPriceUsd: 22.00,
    img: "https://images.unsplash.com/photo-1541643600914-78b084683601?w=600",
    gallery: [
      "https://images.unsplash.com/photo-1541643600914-78b084683601?w=600",
      "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=600"
    ],
    hasVariants: true,
    colors: [
      { name: "Flacon Navy", hex: "#0f172a" },
      { name: "Flacon Bleu Azur", hex: "#3b82f6" }
    ],
    sizes: ["50ml", "100ml"],
    formats: [],
    wholesaleThreshold: 3,
    wholesaleTiers: [
      { minQty: 3, label: "3+ pcs", name: "Pack 3 Parfums", unitUsd: 12.80, advantage: "Réduction spéciale dès 3 parfums" },
      { minQty: 6, label: "6+ pcs", name: "Gros 6+ Parfums", unitUsd: 11.20, advantage: "Tarif gros dès 6 parfums" },
      { minQty: 12, label: "12+ pcs", name: "Gros 12+ Parfums", unitUsd: 9.80, advantage: "Tarif distributeur dès 12 parfums" }
    ]
  },
  {
    id: "prd-montre-03",
    title: "Montre Minimaliste Bleu Navy",
    desc: "Boîtier élégant en acier avec bracelet confortable pour un usage quotidien.",
    category: "Bijoux & Montres",
    subCategory: "Montres Homme (Classiques & Sport)",
    stock: 10,
    priceUsd: 14.00,
    oldPriceUsd: 20.00,
    img: "https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=600",
    gallery: [
      "https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=600"
    ],
    hasVariants: false,
    colors: [{ name: "Bleu Marine", hex: "#0f172a" }],
    sizes: ["Standard"],
    formats: [],
    wholesaleThreshold: 5,
    wholesaleTiers: [
      { minQty: 5, label: "5+ pcs", name: "Gros 5+", unitUsd: 11.00, advantage: "Tarif gros dès 5 montres" },
      { minQty: 10, label: "10+ pcs", name: "Gros 10+", unitUsd: 9.50, advantage: "Tarif gros dès 10 montres" }
    ]
  },
  {
    id: "prd-vetement-04",
    title: "Survêtement Technique Yorkide",
    desc: "Coupe moderne pour entraînement et détente, disponible en plusieurs tailles et couleurs.",
    category: "Mode Homme",
    subCategory: "Vêtements de Sport & Maillots",
    stock: 10,
    priceUsd: 18.00,
    oldPriceUsd: 25.00,
    img: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=600",
    gallery: [
      "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=600"
    ],
    hasVariants: true,
    colors: [
      { name: "Bleu Marine", hex: "#0f172a" },
      { name: "Bleu Ciel", hex: "#38bdf8" }
    ],
    sizes: ["S", "M", "L", "XL"],
    formats: [],
    wholesaleThreshold: 5,
    wholesaleTiers: [
      { minQty: 5, label: "5+ pcs", name: "Gros 5+", unitUsd: 14.00, advantage: "Tarif gros dès 5 ensembles" },
      { minQty: 15, label: "15+ pcs", name: "Gros 15+", unitUsd: 11.80, advantage: "Tarif gros dès 15 ensembles" }
    ]
  }
];

// Pour le menu public uniquement : masque ce qui n'a pas de stock.
// L'admin doit continuer à utiliser YORKIDE_CATEGORIES.
function obtenirCategoriesVisibles(categories, produits) {
  const enStock = produits.filter((p) => (Number(p.stock) || 0) > 0);

  return categories
    .map((cat) => ({
      ...cat,
      subCategories: cat.subCategories.filter((sub) =>
        enStock.some((p) =>
          (cat.id === "cat-vedette" || p.category === cat.name) &&
          p.subCategory === sub.name
        )
      )
    }))
    .filter((cat) =>
      cat.id === "cat-tout" ||
      cat.subCategories.length > 0 ||
      enStock.some((p) => p.category === cat.name)
    );
}
