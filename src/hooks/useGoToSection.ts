import { useNavigate } from '@tanstack/react-router';

/** Goes to a section of the home page: scrolls to it, and moves focus there so Tab carries on
    from the section instead of from the link that was used */
export const useGoToSection = () => {
  const navigate = useNavigate();

  return async (id: string) => {
    await navigate(id === 'top' ? { to: '/' } : { to: '/', hash: id });
    const section = document.getElementById(id);
    if (!section) return;
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
    // The router scrolls too, but not when the URL already has this hash
    section.scrollIntoView();
  };
};
