import { MdClose } from 'react-icons/md';
import ModalOverlay from '@/components/ModalOverlay';

function PolicyBlock({ block }) {
  if (Array.isArray(block)) {
    return (
      <ul>
        {block.map((item) => <li key={item}>{item}</li>)}
      </ul>
    );
  }
  return <p>{block}</p>;
}

export default function PolicyModal({ policy, onClose }) {
  if (!policy) return null;

  return (
    <ModalOverlay show onClose={onClose} size="lg" label={policy.title}>
      <div className="policy-modal">
        <div className="policy-modal__header">
          <h2>{policy.title}</h2>
          <button type="button" className="policy-modal__close" onClick={onClose} aria-label="關閉" autoFocus>
            <MdClose size={24} />
          </button>
        </div>
        <div className="policy-modal__body">
          {policy.intro.map((text) => <p key={text}>{text}</p>)}
          {policy.sections.map((section) => (
            <section key={section.title}>
              <h3>{section.title}</h3>
              {section.blocks.map((block) => <PolicyBlock key={String(block)} block={block} />)}
            </section>
          ))}
        </div>
      </div>
    </ModalOverlay>
  );
}
