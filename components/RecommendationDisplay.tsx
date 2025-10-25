import React from 'react';
import { FlaskConical, Leaf, ShoppingCart } from 'lucide-react';
import type { ChemicalRecommendation } from '../types';

interface RecommendationDisplayProps {
  recommendation: string;
  isGenerating: boolean;
}

const SkeletonLoader: React.FC = () => (
    <div className="animate-pulse">
        <div className="bg-amber-600/10 border border-amber-500/20 rounded-lg p-4 mb-6">
            <div className="h-6 bg-gray-700 rounded w-3/4 mb-4"></div>
            <div className="space-y-3">
                <div className="flex gap-4 items-center">
                    <div className="w-12 h-12 bg-gray-700 rounded-md"></div>
                    <div className="flex-1 space-y-2">
                        <div className="h-4 bg-gray-700 rounded w-3/4"></div>
                        <div className="h-3 bg-gray-700 rounded w-full"></div>
                    </div>
                </div>
                 <div className="flex gap-4 items-center">
                    <div className="w-12 h-12 bg-gray-700 rounded-md"></div>
                    <div className="flex-1 space-y-2">
                        <div className="h-4 bg-gray-700 rounded w-3/4"></div>
                        <div className="h-3 bg-gray-700 rounded w-full"></div>
                    </div>
                </div>
            </div>
        </div>
        <div className="space-y-4">
            <div className="h-5 bg-gray-700 rounded w-1/2 mb-3"></div>
            <div className="h-4 bg-gray-700 rounded w-full"></div>
            <div className="h-4 bg-gray-700 rounded w-full"></div>
            <div className="h-5 bg-gray-700 rounded w-1/2 mt-6 mb-3"></div>
            <div className="h-4 bg-gray-700 rounded w-full"></div>
        </div>
    </div>
);

const ChemicalProductCard: React.FC<{ product: ChemicalRecommendation }> = ({ product }) => {
    const shoppingUrl = `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(product.productName)}`;

    return (
        <div className="flex flex-col sm:flex-row items-start gap-4 p-4 bg-gray-800 rounded-lg ring-1 ring-gray-700/50">
            <div className="flex-shrink-0 bg-amber-900/50 p-3 rounded-md">
                <FlaskConical className="w-8 h-8 text-amber-300" />
            </div>
            <div className="flex-grow">
                <h4 className="font-bold text-white">{product.productName}</h4>
                <p className="text-sm text-amber-300 font-medium mb-1">{product.type}</p>
                <p className="text-sm text-gray-400">{product.notes}</p>
            </div>
            <a 
                href={shoppingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 sm:mt-0 w-full sm:w-auto flex-shrink-0 inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md transition-colors"
            >
                <ShoppingCart className="w-4 h-4 mr-2" />
                Shop Online
            </a>
        </div>
    );
};

const RecommendationDisplay: React.FC<RecommendationDisplayProps> = ({ recommendation, isGenerating }) => {

  const parseRecommendation = (text: string): { chemicals: ChemicalRecommendation[], otherHtml: string } => {
    let chemicals: ChemicalRecommendation[] = [];
    let otherHtml = text;

    // More robust regex to find a JSON array within a code block, ignoring the language hint.
    const chemicalRegex = /```(?:json)?\s*(\[[\s\S]*?\])\s*```/;
    const chemicalMatch = text.match(chemicalRegex);
    
    if (chemicalMatch && chemicalMatch[1]) {
        try {
            chemicals = JSON.parse(chemicalMatch[1]);
            // Remove the matched chemical JSON block from the main text to avoid duplication
            otherHtml = text.replace(chemicalRegex, '');
        } catch (e) {
            console.error("Failed to parse chemical recommendations JSON:", e);
        }
    }

    const formattedOther = otherHtml
      .replace(/\*\*(.*?)\*\*/g, '<strong class="font-semibold text-emerald-300">$1</strong>')
      .replace(/^(#{1,3}) (.*)/gm, (match, hashes, content) => {
        const level = hashes.length;
        if (level === 1) return `<h2 class="text-2xl font-bold text-white mt-8 mb-3">${content}</h2>`;
        if (level === 2) return `<h3 class="text-xl font-semibold text-white mt-6 mb-2">${content}</h3>`;
        return `<h4 class="text-lg font-semibold text-emerald-400 mt-4 mb-1">${content}</h4>`;
      })
      .replace(/^(\s*)(\*|-) (.*)/gm, '<li class="ml-5 list-disc mb-1.5">$3</li>');

    return { chemicals, otherHtml: formattedOther };
  };

  const { chemicals, otherHtml } = parseRecommendation(recommendation);

  const renderContent = () => {
    if (isGenerating) {
        return <SkeletonLoader />;
    }
    if (!recommendation) {
        return (
            <div className="flex flex-col items-center justify-center h-full text-center text-gray-500 py-10">
                <div className="bg-gray-700/50 p-6 rounded-full mb-4">
                    <Leaf className="w-16 h-16 text-emerald-600" />
                </div>
                <p className="font-medium text-gray-300 text-lg">Your farming plan will appear here</p>
                <p className="text-sm text-gray-400 max-w-xs mt-1">Fill out your crop details above and let AgroSage generate a personalized plan for you.</p>
            </div>
        );
    }
    return (
        <div className="prose prose-invert prose-green max-w-none text-gray-300 leading-relaxed">
          {chemicals.length > 0 && (
            <div className="not-prose bg-amber-900/40 border border-amber-500/40 rounded-lg p-5 mb-6">
              <h3 className="text-xl font-bold text-amber-300 flex items-center mt-0 mb-4">
                <FlaskConical className="mr-2.5" />
                Chemical & Product Recommendations
              </h3>
              <div className="space-y-4">
                {chemicals.map((product) => (
                    <ChemicalProductCard key={product.productName} product={product} />
                ))}
              </div>
            </div>
          )}
          <div dangerouslySetInnerHTML={{ __html: otherHtml }} />
        </div>
    );
  };

  return (
    <div className="bg-gray-800/50 backdrop-blur-sm p-6 rounded-2xl shadow-lg min-h-[300px] ring-1 ring-white/10">
      <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-400 mb-4">
        Step 3: AI Recommendations
      </h2>
      {renderContent()}
    </div>
  );
};

export default RecommendationDisplay;