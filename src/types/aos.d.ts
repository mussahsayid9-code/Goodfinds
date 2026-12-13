declare module "aos" {
  type AOSOptions = {
    offset?: number;
    duration?: number;
    once?: boolean;
  };

  const AOS: {
    init: (options?: AOSOptions) => void;
    refresh: () => void;
  };

  export default AOS;
}
