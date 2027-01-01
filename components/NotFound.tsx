import Link from 'next/link';
import Layout from './Layout';

export default function RecipeNotFound({ shared }: { shared?: boolean }) {
  return (
    <Layout title="Recipe not found | CulinAI">
      <div className="wrap py-16">
        <h1 className="title mb-4 text-5xl">We can’t find that recipe</h1>
        <p className="mb-8 max-w-[32em] text-xl">
          {shared ? 'The link looks incomplete. Ask for it to be sent again.' : 'Recipes stay in the browser they were made in. To open one somewhere else, use Share on the recipe.'}
        </p>
        <Link href="/" className="btn-main">Make a new recipe</Link>
      </div>
    </Layout>
  );
}
