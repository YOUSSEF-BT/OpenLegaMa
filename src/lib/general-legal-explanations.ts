import type { SupportedLanguage } from "./chat-config";
import type { CanonicalLegalIntent } from "./legal-query-understanding";

type CanonicalGeneralExplanationIntent = Extract<
  CanonicalLegalIntent,
  | "GENERAL_LEGAL_PROFESSION"
  | "GENERAL_LEGAL_PROFESSIONAL_OUTCOME"
  | "LEGAL_ROLE_COMPARISON"
>;

const EXPLANATIONS: Record<
  CanonicalGeneralExplanationIntent,
  Record<SupportedLanguage, string>
> = {
  GENERAL_LEGAL_PROFESSION: {
    fr: "Un avocat conseille son client, analyse les faits et les documents, explique les règles et les risques, prépare une stratégie et défend les intérêts de son client. Selon la situation, il peut rédiger des actes, négocier, accompagner une procédure ou plaider devant une juridiction. La décision finale appartient toutefois au juge ou à l’autorité compétente.",
    en: "A lawyer advises the client, analyses the facts and documents, explains the applicable rules and risks, prepares a strategy, and defends the client’s interests. Depending on the matter, a lawyer may draft documents, negotiate, handle proceedings, or represent the client in court. The final decision still belongs to the judge or competent authority.",
    ar: "يقدم المحامي المشورة لموكله، ويحلل الوقائع والوثائق، ويشرح القواعد والمخاطر، ويعد استراتيجية للدفاع عن مصالحه. وقد يحرر الوثائق أو يتفاوض أو يتابع الإجراءات أو يترافع أمام المحكمة بحسب طبيعة القضية. غير أن القرار النهائي يبقى من اختصاص القاضي أو الجهة المختصة.",
  },
  GENERAL_LEGAL_PROFESSIONAL_OUTCOME: {
    fr: "Un avocat ne peut pas garantir avec certitude qu’il gagnera un procès, car l’issue dépend des faits, des preuves, de l’appréciation du juge, de la procédure et du droit applicable. Il peut conseiller son client, évaluer les chances de succès, expliquer les risques et défendre une stratégie, mais il ne doit pas promettre une victoire certaine.",
    en: "A lawyer cannot guarantee with certainty that a case will be won because the outcome depends on the facts, the evidence, the judge’s assessment, the procedure, and the applicable law. A lawyer may advise the client, assess the chances of success, explain the risks, and defend a strategy, but should not promise a certain victory.",
    ar: "لا يمكن للمحامي أن يضمن على وجه اليقين ربح القضية، لأن النتيجة تتوقف على الوقائع والأدلة وتقدير القاضي والإجراءات والقانون الواجب التطبيق. ويمكنه تقديم المشورة وتقييم فرص النجاح وشرح المخاطر والدفاع عن استراتيجية مناسبة، لكنه لا ينبغي أن يعد بانتصار مؤكد.",
  },
  LEGAL_ROLE_COMPARISON: {
    fr: "L’avocat conseille et défend les intérêts de son client. Le juge reste impartial, dirige ou contrôle la procédure selon sa fonction, apprécie les arguments et les preuves, puis rend la décision. L’avocat représente une partie ; le juge tranche le litige.",
    en: "A lawyer advises and defends the client’s interests. A judge remains impartial, manages or supervises the proceedings as required, assesses the arguments and evidence, and makes the decision. The lawyer represents a party; the judge decides the dispute.",
    ar: "ينصح المحامي موكله ويدافع عن مصالحه. أما القاضي فيلتزم الحياد، ويشرف على الإجراءات بحسب اختصاصه، ويقدر الحجج والأدلة، ثم يصدر القرار. يمثل المحامي أحد الأطراف، بينما يفصل القاضي في النزاع.",
  },
};

export function renderCanonicalGeneralLegalExplanation(
  intent: CanonicalLegalIntent,
  language: SupportedLanguage
): string | null {
  if (!(intent in EXPLANATIONS)) return null;
  return EXPLANATIONS[intent as CanonicalGeneralExplanationIntent][language];
}
