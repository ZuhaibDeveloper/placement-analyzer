/** The guided tour's steps. Shared by the tour UI and /api/tts, which only ever speaks these lines. */
export type TourStep = { target?: string; title: string; text: string; voice: string };

export const tourSteps: TourStep[] = [
  {
    title: "Welcome to PrepMint",
    text: "In under a minute, here's how to turn your resume and a job post into a placement-ready plan.",
    voice: "Welcome to PrepMint. In under a minute, I'll show you how to turn your resume and a job post into a placement-ready plan.",
  },
  {
    target: "role",
    title: "Name the role",
    text: "Optional, but it sharpens the advice and makes the interview questions specific to that role.",
    voice: "First, type the role you're aiming for. It's optional, but it makes the advice and the interview questions much sharper.",
  },
  {
    target: "resume",
    title: "Add your resume",
    text: "Paste the text, upload a PDF, or simply drop the PDF onto the box. You can edit the extracted text.",
    voice: "Next, add your resume. Paste it, upload a PDF, or just drag and drop the file onto this box.",
  },
  {
    target: "job",
    title: "Add the job description",
    text: "Paste the full job post. The more complete it is, the more accurate your score and gap map.",
    voice: "Now paste the full job description. The more complete it is, the more accurate your match will be.",
  },
  {
    target: "analyze",
    title: "Run the analysis",
    text: "Gemini AI compares both in seconds. If AI is busy, a local analysis still gives you a result.",
    voice: "Hit analyze. Gemini compares everything in seconds, and if the AI is ever busy, a local analysis still has your back.",
  },
  {
    target: "report",
    title: "Read your readiness report",
    text: "Your match score, strengths, skill gaps, next three moves and role-specific interview questions land here.",
    voice: "Your report appears right here: a match score, your strengths, the gaps to close, your next three moves, and interview questions to rehearse.",
  },
  {
    target: "sample",
    title: "See it in action",
    text: "No resume handy? Load sample data and run a real analysis instantly.",
    voice: "Want to see it in action right now? Load the sample data and run a real analysis. Good luck with your placements!",
  },
];

/** Short content hash, used as a cache-busting version in audio URLs. */
export function voiceVersion(text: string) {
  let hash = 5381;
  for (let i = 0; i < text.length; i += 1) hash = ((hash << 5) + hash + text.charCodeAt(i)) >>> 0;
  return hash.toString(36);
}
