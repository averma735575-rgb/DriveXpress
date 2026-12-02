const env = import.meta.env;

export const contactDetails = {
  whatsapp: env.VITE_COMPANY_WHATSAPP?.trim() || '',
  phone: env.VITE_COMPANY_PHONE?.trim() || '',
  email: env.VITE_COMPANY_EMAIL?.trim() || '',
  address: env.VITE_COMPANY_ADDRESS?.trim() || '',
  mapsUrl: env.VITE_COMPANY_MAPS_URL?.trim() || '',
};

export const contactLinks = {
  whatsapp: contactDetails.whatsapp ? `https://wa.me/${contactDetails.whatsapp.replace(/\D/g, '')}` : '',
  phone: contactDetails.phone ? `tel:${contactDetails.phone.replace(/[^+\d]/g, '')}` : '',
  email: contactDetails.email ? `mailto:${contactDetails.email}` : '',
  maps: contactDetails.mapsUrl || (contactDetails.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(contactDetails.address)}` : ''),
  mapEmbed: contactDetails.address ? `https://maps.google.com/maps?q=${encodeURIComponent(contactDetails.address)}&output=embed` : '',
};
