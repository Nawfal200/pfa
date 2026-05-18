import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Header from '../components/Header';
import '../css/variables.css';
import './LegalPages.css';

const TermsConditions = () => {
  const navigate = useNavigate();
  const { i18n } = useTranslation();
  const isFr = (i18n.language || 'fr').startsWith('fr');

  const sections = isFr
    ? [
        {
          icon: '📋',
          title: 'Objet et Champ d\'Application',
          content: [
            'Les présentes Conditions Générales de Vente (CGV) régissent l\'ensemble des relations commerciales entre Pâtisserie Artisanale et ses clients.',
            'Toute commande passée sur notre site implique l\'acceptation pleine et entière des présentes CGV. Pâtisserie Artisanale se réserve le droit de les modifier à tout moment.',
            'Ces CGV s\'appliquent exclusivement aux commandes passées en ligne sur notre plateforme.',
          ],
        },
        {
          icon: '🎂',
          title: 'Produits',
          content: [
            'Nos pâtisseries sont préparées à la commande avec des ingrédients frais et de qualité artisanale. Les photos présentées sur le site sont représentatives mais peuvent légèrement varier selon la saison et les disponibilités.',
            'La liste des allergènes est disponible sur demande. Nous vous encourageons à nous informer de toute allergie ou intolerance alimentaire avant la commande.',
            'Certains produits sont disponibles en quantité limitée. En cas d\'indisponibilité après validation de commande, nous vous contacterons dans les plus brefs délais.',
          ],
        },
        {
          icon: '💳',
          title: 'Prix et Paiement',
          content: [
            'Tous les prix sont indiqués en euros (€) toutes taxes comprises (TTC).',
            'Les frais de livraison sont calculés en fonction de votre adresse et displayés avant la validation finale de votre commande. La livraison est offerte à partir de 50 €.',
            'Modes de paiement acceptés : carte bancaire (Visa, Mastercard, CB) via notre partenaire Stripe, ou paiement à la livraison (espèces ou carte).',
            'Le paiement en ligne est sécurisé par le protocole SSL (TLS 1.3). Vos données bancaires ne sont jamais stockées sur nos serveurs.',
          ],
        },
        {
          icon: '📦',
          title: 'Commandes et Confirmation',
          content: [
            'Toute commande est définitive après validation du paiement. Vous recevrez un email de confirmation récapitulant votre commande et les informations de livraison.',
            'Votre commande peut être annulée sans frais jusqu\'à 24 heures avant la date de livraison prévue. Passé ce délai, l\'annulation n\'est pas possible.',
            'Pour les commandes sur devis (gâteaux personnalisés), un devis vous sera envoyé par le chef. La commande sera confirmée à réception du paiement du devis.',
          ],
        },
        {
          icon: '🚚',
          title: 'Livraison',
          content: [
            'Nous livrons dans la zone de Casablanca et ses environs (rayon de 30 km). Les délais de livraison sont indiqués lors de la commande selon les créneaux disponibles.',
            'Nos livraisons sont effectuées avec le plus grand soin pour préserver l\'intégrité de vos pâtisseries. Des emballages isothermes sont utilisés pour maintenir la fraîcheur.',
            'En cas d\'absence lors de la livraison, un second passage sera tenté. Au-delà, une reprogrammation peut entraîner des frais supplémentaires.',
            'Pâtisserie Artisanale ne peut être tenu responsable des retards dus à des cas de force majeure (conditions météorologiques, grèves, etc.).',
          ],
        },
        {
          icon: '↩',
          title: 'Retours et Remboursements',
          content: [
            'En raison de la nature périssable des produits, aucun retour n\'est accepté après livraison.',
            'En cas de problème avéré (produit défectueux, erreur de commande), contactez-nous dans les 2 heures suivant la livraison avec photos à l\'appui. Nous procéderons à un remboursement ou remplacement selon les cas.',
            'Les remboursements sont effectués par le même moyen de paiement utilisé lors de la commande, dans un délai de 5 à 10 jours ouvrés.',
          ],
        },
        {
          icon: '⚖',
          title: 'Responsabilité',
          content: [
            'Pâtisserie Artisanale s\'engage à tout mettre en œuvre pour assurer la qualité et la fraîcheur de ses produits. Notre responsabilité est limitée au montant de la commande concernée.',
            'Il appartient au client de vérifier que les produits commandés sont conformes à ses besoins, notamment en matière d\'allergies et d\'intolérances alimentaires.',
            'L\'utilisation du site est placée sous la responsabilité exclusive de l\'utilisateur.',
          ],
        },
        {
          icon: '⚙',
          title: 'Droit Applicable et Litiges',
          content: [
            'Les présentes CGV sont soumises au droit marocain. En cas de litige, une solution amiable sera recherchée en priorité.',
            'À défaut de règlement amiable, le litige sera porté devant les tribunaux compétents de Casablanca, Maroc.',
            'Pour toute réclamation : contact@patisserie.ma ou +212 522 00 00 00.',
          ],
        },
      ]
    : [
        {
          icon: '📋',
          title: 'Purpose and Scope',
          content: [
            'These General Terms and Conditions of Sale (GTC) govern all commercial relations between Pâtisserie Artisanale and its customers.',
            'Any order placed on our site implies full and unconditional acceptance of these GTC. Pâtisserie Artisanale reserves the right to modify them at any time.',
            'These GTC apply exclusively to orders placed online on our platform.',
          ],
        },
        {
          icon: '🎂',
          title: 'Products',
          content: [
            'Our pastries are prepared to order using fresh, artisanal-quality ingredients. Photos on the site are representative but may vary slightly by season and availability.',
            'The allergen list is available on request. We encourage you to inform us of any food allergies or intolerances before ordering.',
            'Some products are available in limited quantities. If unavailable after order confirmation, we will contact you promptly.',
          ],
        },
        {
          icon: '💳',
          title: 'Pricing and Payment',
          content: [
            'All prices are listed in euros (€) including all applicable taxes.',
            'Delivery fees are calculated based on your address and displayed before final order confirmation. Free delivery over €50.',
            'Accepted payment methods: credit card (Visa, Mastercard, CB) via our partner Stripe, or cash on delivery.',
            'Online payment is secured by SSL protocol (TLS 1.3). Your banking data is never stored on our servers.',
          ],
        },
        {
          icon: '📦',
          title: 'Orders and Confirmation',
          content: [
            'All orders are final after payment confirmation. You will receive a confirmation email summarizing your order and delivery details.',
            'Your order can be cancelled free of charge up to 24 hours before the scheduled delivery date. Cancellation is not possible after that.',
            'For quote-based orders (custom cakes), a quote will be sent by the chef. The order is confirmed upon receipt of payment.',
          ],
        },
        {
          icon: '🚚',
          title: 'Delivery',
          content: [
            'We deliver within the Casablanca area and surroundings (30 km radius). Delivery times are indicated during the order process based on available time slots.',
            'Our deliveries are carried out with the utmost care to preserve the integrity of your pastries. Insulated packaging is used to maintain freshness.',
            'If you are absent at delivery time, a second attempt will be made. Beyond that, rescheduling may incur additional fees.',
            'Pâtisserie Artisanale cannot be held responsible for delays due to force majeure events (weather conditions, strikes, etc.).',
          ],
        },
        {
          icon: '↩',
          title: 'Returns and Refunds',
          content: [
            'Due to the perishable nature of our products, no returns are accepted after delivery.',
            'In the event of a proven issue (defective product, order error), contact us within 2 hours of delivery with supporting photos. We will issue a refund or replacement as appropriate.',
            'Refunds are processed via the same payment method used at the time of the order, within 5 to 10 business days.',
          ],
        },
        {
          icon: '⚖',
          title: 'Liability',
          content: [
            'Pâtisserie Artisanale is committed to ensuring the quality and freshness of its products. Our liability is limited to the amount of the order in question.',
            'It is the customer\'s responsibility to verify that ordered products meet their needs, particularly regarding food allergies and intolerances.',
            'Use of the site is under the exclusive responsibility of the user.',
          ],
        },
        {
          icon: '⚙',
          title: 'Governing Law and Disputes',
          content: [
            'These GTC are governed by Moroccan law. In the event of a dispute, an amicable resolution will be sought first.',
            'If no amicable resolution is reached, the dispute will be brought before the competent courts of Casablanca, Morocco.',
            'For any complaint: contact@patisserie.ma or +212 522 00 00 00.',
          ],
        },
      ];

  return (
    <div className="legal-page">
      <Header />

      <div className="legal-hero">
        <div className="legal-hero-bg" />
        <div className="legal-hero-content">
          <span className="legal-badge">{isFr ? 'Documentation Légale' : 'Legal Documentation'}</span>
          <h1 className="legal-title">{isFr ? 'Conditions Générales de Vente' : 'Terms & Conditions'}</h1>
          <p className="legal-subtitle">
            {isFr
              ? 'Veuillez lire attentivement ces conditions avant de passer votre commande sur notre plateforme.'
              : 'Please read these terms carefully before placing an order on our platform.'}
          </p>
          <div className="legal-meta">
            <span>
              {isFr ? 'Version en vigueur depuis : ' : 'In effect since: '}
              {new Date().toLocaleDateString(isFr ? 'fr-FR' : 'en-GB', { year: 'numeric', month: 'long', day: 'numeric' })}
            </span>
          </div>
        </div>
      </div>

      <div className="legal-container">
        <div className="legal-toc">
          <h3>{isFr ? 'Table des matières' : 'Table of contents'}</h3>
          <ol>
            {sections.map((s, i) => (
              <li key={i}>
                <a href={`#section-${i}`}>{s.title}</a>
              </li>
            ))}
          </ol>
        </div>

        <div className="legal-content">
          {sections.map((section, i) => (
            <section key={i} id={`section-${i}`} className="legal-section">
              <div className="legal-section-header">
                <span className="legal-section-icon">{section.icon}</span>
                <h2 className="legal-section-title">
                  <span className="legal-section-num">{String(i + 1).padStart(2, '0')}</span>
                  {section.title}
                </h2>
              </div>
              <div className="legal-section-body">
                {section.content.map((para, j) => (
                  <p key={j}>{para}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>

      <div className="legal-footer-nav">
        <button className="legal-back-btn" onClick={() => navigate(-1)}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M19 12H5M12 5l-7 7 7 7" />
          </svg>
          {isFr ? 'Retour' : 'Back'}
        </button>
        <span className="legal-footer-brand">Pâtisserie Artisanale © {new Date().getFullYear()}</span>
      </div>
    </div>
  );
};

export default TermsConditions;
