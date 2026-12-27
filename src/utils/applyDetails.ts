/**
 * Reads what a job form needs, and the profile lacks, out of the resume the
 * user already uploaded. The user sees and can correct every value before it is
 * saved, so a blank is better than a doubtful guess.
 */
export interface ApplyDetails { full_name: string; phone: string; city: string; degree: string; school: string; year: string }

// Saved resumes are often one long line, so nothing here relies on line breaks.
const CITIES = ('Hyderabad,Secunderabad,Bengaluru,Bangalore,Chennai,Mumbai,Navi Mumbai,Pune,Delhi,New Delhi,Noida,Greater Noida,Gurugram,Gurgaon,Ghaziabad,Faridabad,Kolkata,Ahmedabad,Gandhinagar,Surat,Vadodara,Rajkot,Jaipur,Jodhpur,Kota,Udaipur,Lucknow,Kanpur,Prayagraj,Varanasi,Agra,Meerut,Bareilly,Gorakhpur,Patna,Ranchi,Jamshedpur,Dhanbad,Bhubaneswar,Cuttack,Rourkela,Bhopal,Indore,Gwalior,Jabalpur,Raipur,Bhilai,Nagpur,Nashik,Aurangabad,Kolhapur,Solapur,Thane,Visakhapatnam,Vizag,Vijayawada,Guntur,Tirupati,Nellore,Kurnool,Kadapa,Anantapur,Rajahmundry,Kakinada,Eluru,Ongole,Bhimavaram,Srikakulam,Vizianagaram,Warangal,Hanamkonda,Karimnagar,Khammam,Nizamabad,Nalgonda,Mahabubnagar,Coimbatore,Madurai,Tiruchirappalli,Trichy,Salem,Erode,Tirunelveli,Vellore,Thanjavur,Puducherry,Kochi,Thiruvananthapuram,Trivandrum,Kozhikode,Thrissur,Kollam,Mysuru,Mysore,Mangaluru,Mangalore,Hubballi,Belagavi,Davangere,Tumakuru,Chandigarh,Mohali,Ludhiana,Amritsar,Jalandhar,Patiala,Dehradun,Roorkee,Haridwar,Shimla,Jammu,Srinagar,Guwahati,Silchar,Imphal,Shillong,Agartala,Siliguri,Durgapur,Asansol,Panaji').split(',');
const CITY = new RegExp(`\\b(${[...CITIES].sort((a, b) => b.length - a.length).join('|')})\\b`, 'i');

const DEGREE = /\b(B\.?\s?Tech|M\.?\s?Tech|B\.E\b|BE\b(?=\s*(?:in|[-,(–]))|Bachelor(?:'?s)?(?:\s+of)?\s+(?:Technology|Engineering|Science|Commerce|Arts|Computer Applications?|Business Administration)|Master(?:'?s)?(?:\s+of)?\s+(?:Technology|Engineering|Science|Commerce|Arts|Computer Applications?|Business Administration)|BCA|MCA|BBA|MBA|B\.?\s?Sc|M\.?\s?Sc|B\.?\s?Com|M\.?\s?Com|Diploma)\b\.?(?:\s*(?:\(|in|[-–—:,])\s*((?:Computer|Information|Electronics?|Electrical|Mechanical|Civil|Artificial|Data|Chemical|Instrumentation|Biotechnology|Software|Cyber|Finance|Marketing)[A-Za-z&]*(?:\s+(?:and|&|Science|Technology|Engineering|Intelligence|Machine|Learning|Communications?|Systems?|Security|Application|Applications))*))?/i;
const SCHOOL = /\b((?:[A-Z][A-Za-z.'&]*|of|and|for|the|&)(?:\s+(?:[A-Z][A-Za-z.'&]*|of|and|for|the|&)){0,6}\s+(?:University|Institute|College|Institution|Academy)(?:\s+(?:of|for)(?:\s+(?:[A-Z][A-Za-z.'&]*|and|&)){1,5})?)/;

export function detailsFromResume(resumeText: string, passoutYear?: number | null): Omit<ApplyDetails, 'full_name'> {
  const text = (resumeText || '').replace(/\s+/g, ' ').trim();
  // Contact details sit at the top; further down a city is a college's or an employer's.
  const top = text.slice(0, 500);
  const digits = top.match(/(?:\+\s?91[\s-]*|\b91[\s-]*|\b0|\b|\()([6-9]\d{4})\)?[\s-]?(\d{5})(?!\d)/);
  const degree = text.match(DEGREE);
  // The degree itself is cut out, or its last words read as the start of the college's name.
  const end = degree ? degree.index! + degree[0].length : 0;
  const around = degree ? `${text.slice(end, end + 200)} | ${text.slice(Math.max(0, degree.index! - 160), degree.index!)}` : '';
  const school = around.match(SCHOOL)?.[1].replace(/^(?:of|and|for|the|&|education)\s+/i, '').trim() || '';
  return {
    phone: digits ? `+91 ${digits[1]}${digits[2]}` : '',
    city: top.match(CITY)?.[1] || '',
    degree: degree ? [degree[1].replace(/\s+/g, ' '), degree[2]?.trim()].filter(Boolean).join(' in ') : '',
    school: school.length <= 90 ? school : '',
    year: passoutYear ? String(passoutYear) : '',
  };
}
