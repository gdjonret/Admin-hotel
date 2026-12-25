import React, { useState } from 'react';
import { 
  MdSearch, MdExpandMore, MdExpandLess, MdEmail, MdPhone,
  MdChevronRight
} from 'react-icons/md';
import './helpdesk-sidebar.css';

const HelpDesk = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('all');
  const [expandedFaqs, setExpandedFaqs] = useState([]);
  const [showAll, setShowAll] = useState(false);
  
  // Topics for sidebar
  const topics = [
    { id: 'all', name: 'Tous les sujets', count: 22 },
    { id: 'reservations', name: 'Réservations', count: 6 },
    { id: 'rooms', name: 'Chambres', count: 4 },
    { id: 'payments', name: 'Paiements', count: 3 },
    { id: 'guests', name: 'Clients', count: 2 },
    { id: 'taxes', name: 'Taxes', count: 2 },
    { id: 'reports', name: 'Rapports', count: 5 }
  ];
  
  // FAQs
  const faqs = [
    // RÉSERVATIONS
    {
      id: 1,
      category: 'reservations',
      question: 'Comment créer une nouvelle réservation ?',
      answer: 'Allez dans Réservations → Cliquez sur "Nouvelle réservation" → Sélectionnez le type de chambre → Choisissez les dates d\'arrivée et de départ → Remplissez les informations du client (nom, email, téléphone) → Vérifiez le prix total → Cliquez sur "Créer la réservation".',
      popular: true
    },
    {
      id: 2,
      category: 'reservations',
      question: 'Comment fonctionne la disponibilité des chambres ?',
      answer: 'Le système gère la disponibilité automatiquement. Lorsqu\'un client réserve (en ligne ou via l\'admin), la disponibilité diminue immédiatement pour ce type de chambre, même si aucune chambre spécifique n\'est encore attribuée. Cela empêche les surréservations. Vous attribuerez une chambre physique spécifique plus tard. Si un client ne se présente pas (No-Show), le système annule automatiquement la réservation après 24h et libère la disponibilité.',
      popular: true
    },
    {
      id: 3,
      category: 'reservations',
      question: 'Comment modifier une réservation existante ?',
      answer: 'Allez dans Réservations → Cliquez sur la réservation dans la liste : ses détails s\'ouvrent à droite → Cliquez sur "Modifier la réservation" → Mettez à jour les dates, le type de chambre ou les informations client → Enregistrez. Note: Le prix sera recalculé automatiquement si vous changez les dates ou le type de chambre.',
      popular: false
    },
    {
      id: 4,
      category: 'reservations',
      question: 'Comment annuler une réservation ?',
      answer: 'Allez dans Réservations → Cliquez sur la réservation → Cliquez sur "Annuler la réservation" en bas des détails → Confirmez. La chambre sera automatiquement libérée et redeviendra disponible pour d\'autres réservations.',
      popular: false
    },
    {
      id: 5,
      category: 'reservations',
      question: 'Que signifient les différents statuts de réservation ?',
      answer: 'À confirmer : réservation reçue, à valider par l\'hôtel. Confirmée : le client est attendu. Arrivée en retard : la date d\'arrivée est passée. En séjour : le client est à l\'hôtel. Départ en retard : la date de départ est passée. Séjour terminé : le client est parti. Annulée : réservation annulée. Absent : l\'arrivée n\'a pas été enregistrée avant midi le lendemain ; la réservation peut être restaurée pendant 24 heures.',
      popular: true
    },
    {
      id: 6,
      category: 'reservations',
      question: 'Comment attribuer une chambre spécifique à une réservation ?',
      answer: 'Allez dans Réservations → Cliquez sur la réservation → Cliquez sur "Choisir une chambre" → Sélectionnez une chambre libre du type réservé → Validez. Vous pouvez aussi choisir la chambre au moment d\'enregistrer l\'arrivée.',
      popular: false
    },
    
    // CHAMBRES
    {
      id: 7,
      category: 'rooms',
      question: 'Comment ajouter une nouvelle chambre ?',
      answer: 'Allez dans Chambres → Cliquez sur "+ Nouvelle Chambre" → Entrez le numéro de chambre → Sélectionnez le type de chambre (Standard, Deluxe, Suite) → Choisissez l\'étage → Définissez le statut initial (généralement "Disponible") → Enregistrez.',
      popular: true
    },
    {
      id: 8,
      category: 'rooms',
      question: 'Comment changer le statut d\'une chambre ?',
      answer: 'Allez dans Chambres → Trouvez la chambre → Cliquez sur le menu (⋮) → Sélectionnez "Modifier" → Changez le statut (Disponible, Occupée, Nettoyage, Maintenance, Hors Service) → Enregistrez. Le statut "Occupée" est généralement défini automatiquement lors du check-in.',
      popular: true
    },
    {
      id: 9,
      category: 'rooms',
      question: 'Comment gérer les types de chambres et leurs prix ?',
      answer: 'Allez dans Paramètres → Types de Chambres → Vous pouvez ajouter/modifier les types (Standard, Deluxe, Suite, etc.) → Définissez le prix par nuit, la capacité, les équipements → Ajoutez des photos et descriptions → Enregistrez. Ces informations apparaîtront sur le site public de réservation.',
      popular: false
    },
    {
      id: 10,
      category: 'rooms',
      question: 'Que faire si une chambre nécessite une maintenance ?',
      answer: 'Changez le statut de la chambre en "Maintenance" ou "Hors Service". Cela empêchera le système de l\'attribuer à de nouvelles réservations. Une fois les réparations terminées, remettez le statut sur "Disponible".',
      popular: false
    },
    
    // PAIEMENTS
    {
      id: 11,
      category: 'payments',
      question: 'Comment enregistrer un paiement ?',
      answer: 'Allez dans Réservations → Cliquez sur la réservation → Cliquez sur "Enregistrer un paiement", puis "Nouveau Paiement" (administrateurs seulement) → Entrez le montant → Sélectionnez la méthode (Espèces, Carte bancaire, Virement, Mobile Money) → Ajoutez une note si nécessaire → Enregistrez. Le solde restant sera mis à jour automatiquement.',
      popular: true
    },
    {
      id: 12,
      category: 'payments',
      question: 'Comment émettre un remboursement ?',
      answer: 'Allez dans la réservation → Section "Paiements" → Trouvez le paiement à rembourser → Cliquez sur "Rembourser" → Entrez le montant du remboursement → Confirmez. Le remboursement sera enregistré dans l\'historique des transactions.',
      popular: false
    },
    {
      id: 13,
      category: 'payments',
      question: 'Quelles méthodes de paiement sont acceptées ?',
      answer: 'Le système supporte: Espèces (CASH), Carte bancaire (CARD), Virement bancaire (BANK_TRANSFER), et Mobile Money (MOBILE_MONEY). Vous pouvez sélectionner la méthode appropriée lors de l\'enregistrement de chaque paiement.',
      popular: false
    },
    
    // CLIENTS
    {
      id: 14,
      category: 'guests',
      question: 'Comment ajouter un nouveau client ?',
      answer: 'Les clients sont généralement créés automatiquement lors de la création d\'une réservation. Vous pouvez aussi aller dans Clients → "+ Nouveau Client" → Remplissez nom, prénom, email, téléphone, nationalité → Enregistrez. Le client sera disponible pour les futures réservations.',
      popular: true
    },
    {
      id: 15,
      category: 'guests',
      question: 'Comment voir l\'historique des séjours d\'un client ?',
      answer: 'Allez dans Clients → Trouvez le client dans la liste → Cliquez sur son nom → Vous verrez toutes ses réservations passées et futures, avec les dates, montants payés, et statuts.',
      popular: false
    },
    
    // TAXES
    {
      id: 16,
      category: 'taxes',
      question: 'Comment activer et configurer les taxes ?',
      answer: 'Allez dans Paramètres → Onglet "Taxes" → Activez le système de taxes → Ajoutez les taxes applicables (TVA, Taxe de séjour, etc.) avec leurs taux → Enregistrez. Les taxes seront automatiquement calculées et ajoutées aux nouvelles réservations. Important: Les taxes ne s\'appliquent PAS rétroactivement aux anciennes réservations.',
      popular: true
    },
    {
      id: 17,
      category: 'taxes',
      question: 'Pourquoi certaines réservations n\'ont pas de taxes ?',
      answer: 'Les taxes ne s\'appliquent qu\'aux nouvelles réservations créées APRÈS l\'activation du système de taxes. Les réservations passées (CHECKED_OUT, CANCELLED) conservent leur prix original sans taxes pour respecter l\'accord initial avec le client.',
      popular: false
    },
    
    // RAPPORTS
    {
      id: 18,
      category: 'reports',
      question: 'Que montre la page Rapports ?',
      answer: 'La page Rapports (administrateurs seulement) résume l\'activité en trois parties : 1) Argent reçu - le total des paiements enregistrés, la comparaison avec la période d\'avant et le montant de chaque jour (ou de chaque mois pour une longue période). 2) Pays des clients - les réservations faites pendant la période, par pays. 3) Chambres les plus vendues - les nuits vendues et le montant pour chaque type de chambre. Elle s\'ouvre sur le mois en cours ; en haut de la page, choisissez une autre période : aujourd\'hui, 7 jours, un mois, une année ou vos propres dates.',
      popular: true
    },
    {
      id: 19,
      category: 'reports',
      question: 'Pourquoi l\'argent reçu et le montant des chambres sont-ils différents ?',
      answer: 'L\'argent reçu compte chaque paiement le jour où il est enregistré. Le montant des chambres compte le prix des nuits passées à l\'hôtel pendant la période. Un client peut payer un mois et séjourner un autre mois, ou ne pas avoir encore payé : les deux totaux peuvent donc être différents.',
      popular: true
    },
    {
      id: 20,
      category: 'reports',
      question: 'Que veut dire « 138 sur 300 » dans les nuits vendues ?',
      answer: 'Cela veut dire que 138 nuits ont été vendues sur 300 possibles (nombre de chambres × nombre de jours). Pour une période en cours, seuls les jours déjà passés et aujourd\'hui sont comptés.',
      popular: true
    },
    {
      id: 21,
      category: 'reports',
      question: 'Que veut dire « Non précisé » dans les pays ?',
      answer: 'Ce sont les réservations où le pays du client n\'a pas été indiqué. Pour un rapport plus complet, remplissez le champ Pays quand vous créez ou modifiez une réservation. Les réservations annulées et les clients non venus ne sont pas comptés.',
      popular: false
    },
    {
      id: 22,
      category: 'reports',
      question: 'Comment imprimer un rapport ?',
      answer: 'Choisissez la période, puis cliquez sur "Imprimer" en haut à droite. Pour garder un fichier, choisissez "Enregistrer au format PDF" dans la fenêtre d\'impression.',
      popular: false
    }
  ];
  
  // Filter FAQs
  const filteredFaqs = faqs.filter(faq => {
    const matchesTopic = selectedTopic === 'all' || faq.category === selectedTopic;
    const matchesSearch = searchQuery === '' || 
      faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTopic && matchesSearch;
  });
  
  // Get popular FAQs
  const popularFaqs = filteredFaqs.filter(faq => faq.popular);
  const displayFaqs = showAll ? filteredFaqs : popularFaqs;
  
  // Toggle FAQ
  const toggleFaq = (id) => {
    setExpandedFaqs(prev => 
      prev.includes(id) ? prev.filter(faqId => faqId !== id) : [...prev, id]
    );
  };

  return (
    <div className="helpdesk-sidebar-container">
      {/* Sidebar */}
      <div className="helpdesk-sidebar">
        {/* Topics Section */}
        <div className="sidebar-section">
          <h3 className="sidebar-title">Sujets</h3>
          <ul className="topics-list">
            {topics.map(topic => (
              <li 
                key={topic.id}
                className={`topic-item ${selectedTopic === topic.id ? 'active' : ''}`}
                onClick={() => setSelectedTopic(topic.id)}
              >
                <span className="topic-name">{topic.name}</span>
                <span className="topic-count">{topic.count}</span>
              </li>
            ))}
          </ul>
        </div>
        
        {/* Contact Section */}
        <div className="sidebar-section contact-section">
          <h3 className="sidebar-title">Contact</h3>
          <div className="contact-item">
            <MdEmail className="contact-icon" />
            <div className="contact-info">
              <span className="contact-label">Email</span>
              <span className="contact-value">leprocess@intnet.td</span>
            </div>
          </div>
          <div className="contact-item">
            <MdPhone className="contact-icon" />
            <div className="contact-info">
              <span className="contact-label">Téléphone</span>
              <span className="contact-value">+235 68 88 93 33</span>
            </div>
          </div>
        </div>
      </div>
      
      {/* Main Content */}
      <div className="helpdesk-main">
        {/* Header */}
        <div className="main-header">
          <h1>Centre d'Aide</h1>
        </div>
        
        {/* Search Bar */}
        <div className="search-container">
          <MdSearch className="search-icon" />
          <input 
            type="text" 
            placeholder="Rechercher de l'aide..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        
        {/* Articles Section */}
        <div className="articles-section">
          <h2 className="section-title">
            {showAll ? 'Tous les Articles' : 'Articles Populaires'}
          </h2>
          
          {displayFaqs.length > 0 ? (
            <div className="articles-list">
              {displayFaqs.map(faq => (
                <div key={faq.id} className="article-item">
                  <div 
                    className="article-header"
                    onClick={() => toggleFaq(faq.id)}
                  >
                    <div className="article-title-wrapper">
                      <MdChevronRight 
                        className={`article-icon ${expandedFaqs.includes(faq.id) ? 'expanded' : ''}`}
                      />
                      <h3 className="article-title">{faq.question}</h3>
                    </div>
                    <div className="article-toggle">
                      {expandedFaqs.includes(faq.id) ? 
                        <MdExpandLess /> : <MdExpandMore />
                      }
                    </div>
                  </div>
                  {expandedFaqs.includes(faq.id) && (
                    <div className="article-content">
                      <p>{faq.answer}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="no-results">
              <p>Aucun article trouvé</p>
            </div>
          )}
          
          {/* Show More/Less Button */}
          {!searchQuery && filteredFaqs.length > popularFaqs.length && (
            <button 
              className="show-more-btn"
              onClick={() => setShowAll(!showAll)}
            >
              {showAll ? 'Voir Moins' : 'Voir Plus'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default HelpDesk;
