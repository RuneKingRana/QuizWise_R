import type { ImgHTMLAttributes } from 'react';

export const Icons = {
  // Use the site's favicon as the logo image so it appears consistently across the app
  logo: (props: ImgHTMLAttributes<HTMLImageElement>) => (
    <img src="/favicon.ico" alt="Quizwise" {...props} />
  ),
};
