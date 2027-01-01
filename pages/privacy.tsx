import Layout from '../components/Layout';

const PARTS: [string, string][] = [
  ['Your photo', 'Your browser makes a smaller copy of the photo and sends that copy to our AI provider, Replicate, which passes it to an OpenAI model that lists the food in it. CulinAI itself doesn’t store the photo.'],
  ['What you type', 'Your ingredients, diet, allergies and other choices are sent the same way, to write the recipe.'],
  ['How long the AI provider keeps it', 'Replicate says it deletes the photos, text and pictures sent through its API after an hour. OpenAI follows its own rules.'],
  ['Your recipes and shopping list', 'These stay in this browser, on this device. We can’t see them. Clearing your browsing data deletes them.'],
  ['Share links', 'A share link contains the recipe itself. Anyone with the link can read it, and there is no way to take it back.'],
];

export default function Privacy() {
  return (
    <Layout title="Your photos and privacy | CulinAI" banner={<div className="wrap pb-10 pt-3"><h1 className="title text-[clamp(40px,5.4vw,70px)] leading-none">Your photos and privacy</h1></div>}>
      <div className="wrap py-12">
        <div className="max-w-[40em]">
          {PARTS.map(([title, text]) => (
            <section key={title} className="mb-8">
              <h2 className="mb-1 text-2xl font-bold">{title}</h2>
              <p className="text-[19px]">{text}</p>
            </section>
          ))}
        </div>
      </div>
    </Layout>
  );
}
