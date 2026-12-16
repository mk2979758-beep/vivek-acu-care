import { useEffect } from 'react';

const SITE_NAME = 'Vivek Acupressure & Natural Health Care';

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE_NAME}` : SITE_NAME;
  }, [title]);
}
