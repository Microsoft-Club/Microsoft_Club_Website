import WindowCard from "../components/WindowCard";
import Seo from "../components/Seo";
import { Link } from "react-router-dom";

export interface FlagshipProgramData {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  image?: string;
  highlights: string[];
}

interface FlagshipProgramProps {
  program: FlagshipProgramData;
}

const FlagshipProgram = ({ program }: FlagshipProgramProps) => {
  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <Seo
        title={program.name}
        description={program.tagline}
        path={`/programs/${program.slug}`}
      />

      <Link to="/" className="pixel-button bg-gray-800 text-white">
        Back to Home
      </Link>

      <WindowCard title={`${program.slug}.exe`} titleBg="lime">
        <div className="space-y-6">
          {/* Program heading */}
          <header className="space-y-3">
            <p className="text-sm font-bold uppercase tracking-widest">
              Microsoft Club GIKI
            </p>

            <h1 className="text-3xl md:text-5xl font-bold">{program.name}</h1>

            <p className="text-lg font-semibold">{program.tagline}</p>
          </header>

          {/* Program image */}
          {program.image && (
            <img
              src={program.image}
              alt={`${program.name} cover`}
              className="w-full max-h-96 object-cover border-2 border-black"
            />
          )}

          {/* About */}
          <section className="space-y-3">
            <h2 className="text-2xl font-bold">About the Program</h2>

            <p className="leading-7 whitespace-pre-line">
              {program.description}
            </p>
          </section>

          {/* Highlights */}
          <section className="space-y-3">
            <h2 className="text-2xl font-bold">Program Highlights</h2>

            <ul className="list-disc pl-6 space-y-2">
              {program.highlights.map((highlight, index) => (
                <li key={index}>{highlight}</li>
              ))}
            </ul>
          </section>
        </div>
      </WindowCard>
    </div>
  );
};

export default FlagshipProgram;
