import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Header from '../components/Header';
import '../css/variables.css';
import './LegalPages.css';

const LegalMentions = () => {
  const navigate = useNavigate();
  const { i18n } = useTranslation();
  const isFr = (i18n.language || 'fr').startsWith('fr');

  const sections = isFr
    ? [
        {
          icon: '§',
          title: 'Éditeur du Site',
          content: [
            'Dénomination sociale : Pâtisserie Artisanale',
            'Forme juridique : SARL',
            'Siège social : Anfa, Casablanca, Maroc',
            'Téléphone : +212 522 00 00 00',
            'Email : contact@patisserie.ma',
            'Capital social : 100 000 MAD',
            'RC : 000000 — IF : 00000000',
          ],
        },
        {
          icon: '⚖',
          title: 'Directeur de la Publication',
          content: [
            'Le directeur de la publication est le gérant de la société Pâtisserie Artisanale.',
            'Toute demande relative au contenu éditorial peut être adressée à : contact@patisserie.ma',
          ],
        },
        {
          icon: '🌐',
          title: 'Hébergement',
          content: [
            'Le site est hébergé par : Supabase Inc.',
            'Adresse : 970 Toa Payoh North, Singapour 318992',
            'Site web : https://supabase.com',
          ],
        },
        {
          icon: '🔒',
          title: 'Protection des Données Personnelles',
          content: [
            'Conformément à la loi n°09-08 relative à la protection des personnes physiques à l\'égard du traitement des données à caractère personnel au Maroc, vous disposez des droits d\'accès, de rectification, d\'effacement et d\'opposition concernant vos données.',
            'Les données collectées (nom, email, adresse) sont utilisées uniquement dans le cadre de la gestion de vos commandes et de votre espace client.',
            'Aucune donnée n\'est cédée à des tiers sans votre consentement explicite.',
            'Pour exercer vos droits : contact@patisserie.ma',
          ],
        },
        {
          icon: '🍪',
          title: 'Cookies',
          content: [
            'Ce site utilise des cookies techniques nécessaires au bon fonctionnement de l\'application (session d\'authentification, panier).',
            'Aucun cookie publicitaire n\'est utilisé sans votre consentement.',
            'Vous pouvez configurer votre navigateur pour refuser les cookies, mais certaines fonctionnalités du site pourraient ne plus être accessibles.',
          ],
        },
        {
          icon: '⚡',
          title: 'Propriété Intellectuelle',
          content: [
            'L\'ensemble du contenu de ce site (textes, images, recettes, visuels, logo) est la propriété exclusive de Pâtisserie Artisanale et est protégé par les lois applicables sur la propriété intellectuelle.',
            'Toute reproduction, même partielle, sans autorisation écrite préalable est strictement interdite.',
          ],
        },
        {
          icon: '🔗',
          title: 'Liens Hypertextes',
          content: [
            'Le site peut contenir des liens vers des sites externes. Pâtisserie Artisanale n\'est pas responsable du contenu de ces sites tiers.',
            'La création de liens entrants vers ce site est soumise à autorisation préalable écrite.',
          ],
        },
      ]
    : [
        {
          icon: '§',
          title: 'Website Publisher',
          content: [
            'Company name: Pâtisserie Artisanale',
            'Legal form: LLC',
            'Registered office: Anfa, Casablanca, Morocco',
            'Phone: +212 522 00 00 00',
            'Email: contact@patisserie.ma',
            'Share capital: 100,000 MAD',
            'RC: 000000 — IF: 00000000',
          ],
        },
        {
          icon: '⚖',
          title: 'Publication Director',
          content: [
            'The publication director is the manager of the company Pâtisserie Artisanale.',
            'Any request regarding editorial content may be addressed to: contact@patisserie.ma',
          ],
        },
        {
          icon: '🌐',
          title: 'Hosting',
          content: [
            'The website is hosted by: Supabase Inc.',
            'Address: 970 Toa Payoh North, Singapore 318992',
            'Website: https://supabase.com',
          ],
        },
        {
          icon: '🔒',
          title: 'Personal Data Protection',
          content: [
            'You have the rights of access, rectification, deletion, and objection regarding your personal data.',
            'Data collected (name, email, address) is used solely for order management and your customer account.',
            'No data is shared with third parties without your explicit consent.',
            'To exercise your rights: contact@patisserie.ma',
          ],
        },
        {
          icon: '🍪',
          title: 'Cookies',
          content: [
            'This site uses technical cookies necessary for the application to function (authentication session, cart).',
            'No advertising cookies are used without your consent.',
            'You can configure your browser to refuse cookies, but some features may no longer be available.',
          ],
        },
        {
          icon: '⚡',
          title: 'Intellectual Property',
          content: [
            'All content on this site (texts, images, recipes, visuals, logo) is the exclusive property of Pâtisserie Artisanale and is protected by applicable intellectual property laws.',
            'Any reproduction, even partial, without prior written authorization is strictly prohibited.',
          ],
        },
        {
          icon: '🔗',
          title: 'Hyperlinks',
          content: [
            'The site may contain links to external websites. Pâtisserie Artisanale is not responsible for the content of these third-party sites.',
            'Creating inbound links to this site is subject to prior written authorization.',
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
          <h1 className="legal-title">{isFr ? 'Mentions Légales' : 'Legal Mentions'}</h1>
          <p className="legal-subtitle">
            {isFr
              ? 'Informations légales relatives à l\'éditeur, l\'hébergement et la protection de vos données.'
              : 'Legal information regarding the publisher, hosting, and the protection of your data.'}
          </p>
          <div className="legal-meta">
            <span>
              {isFr ? 'Mise à jour : ' : 'Updated: '}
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

export default LegalMentions;
