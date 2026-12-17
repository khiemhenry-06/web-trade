import { notFound } from "next/navigation";
import { lessons } from "@/content/lessons";
import { LessonReader } from "@/components/learn/LessonReader";

export function generateStaticParams() {
  return lessons.map(({ slug }) => ({ slug }));
}

export default async function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const index = lessons.findIndex((l) => l.slug === slug);
  if (index < 0) notFound();
  return <LessonReader key={slug} index={index} />;
}
