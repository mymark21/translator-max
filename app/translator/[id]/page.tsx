import { getTranslatorById, featuredTranslators } from '../../../data/translators';
import { notFound } from 'next/navigation';
import TranslationArea from '../../../components/TranslationArea';
import TranslatorCard from '../../../components/TranslatorCard';
import ClientTranslatorPage from './ClientTranslatorPage';

interface PageProps {
  params: {
    id: string;
  };
}

export default function TranslatorPage({ params }: PageProps) {
  const translator = getTranslatorById(params.id);
  
  if (!translator) {
    notFound();
  }

  const otherTranslators = featuredTranslators
    .filter(t => t.id !== translator.id)
    .sort(() => 0.5 - Math.random())
    .slice(0, 3);

  return (
    <ClientTranslatorPage 
      translator={translator}
      otherTranslators={otherTranslators}
    />
  );
}
