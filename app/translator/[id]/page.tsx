import { getTranslatorById, featuredTranslators } from '../../../data/translators';
import { notFound } from 'next/navigation';
import TranslationArea from '../../../components/TranslationArea';
import TranslatorCard from '../../../components/TranslatorCard';
import ClientTranslatorPage from './ClientTranslatorPage';
import type { Metadata, ResolvingMetadata } from 'next';

interface PageProps {
  params: {
    id: string;
  };
}

export async function generateMetadata(
  { params }: PageProps,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const translator = getTranslatorById(params.id);

  if (!translator) {
    // Optionally, return default metadata or throw an error if notFound() in the page isn't sufficient
    // For now, relying on the page's notFound() call.
    // If a translator isn't found, the page component will call notFound(),
    // so this metadata might not even be used. 
    // However, returning a sensible default is good practice.
    return {
      title: "Translator Not Found - Translator Max",
      description: "The translator you are looking for could not be found.",
    };
  }

  // const previousImages = (await parent).openGraph?.images || []

  return {
    title: `${translator.name} | Free & AI-Powered`,
    description: translator.shortDescription,
    openGraph: {
      title: `${translator.name} | Free & AI-Powered`,
      description: translator.shortDescription,
      // images: ['/some-specific-page-image.jpg', ...previousImages], // Add specific images if any
    },
    twitter: {
      title: `${translator.name} | Free & AI-Powered`,
      description: translator.shortDescription,
      // images: ['/some-specific-page-image.jpg'], // Add specific images if any
    },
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
