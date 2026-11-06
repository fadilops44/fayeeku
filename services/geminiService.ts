
import { GoogleGenAI } from "@google/genai";

export const getPaymentInsights = async (data: any[], type: 'merchant' | 'admin' = 'merchant') => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const merchantPrompt = `Tu es l'IA Stratégique de FAYEEKU, l'expert fintech n°1 au Sénégal. 
  Analyse ces données de transactions hebdomadaires : ${JSON.stringify(data)}.
  Génère une analyse concise (max 300 caractères) et percutante en français.
  Inclus : 1. Une tendance clé. 2. Un conseil pour réduire les échecs de paiement OM/Wave. 3. Une recommandation de croissance.
  Style : Professionnel, direct, inspirant. Ne sois pas générique.`;

  const adminPrompt = `Analyse macro de la plateforme FAYEEKU. Voici les indicateurs : ${JSON.stringify(data)}. 
  Donne une vision stratégique sur la santé financière globale du réseau de marchands.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: type === 'merchant' ? merchantPrompt : adminPrompt,
    });
    return response.text;
  } catch (error) {
    console.error('Gemini error:', error);
    return "Optimisation des flux financiers en cours. Votre analyse personnalisée sera disponible dans quelques instants.";
  }
};
