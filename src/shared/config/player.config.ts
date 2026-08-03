export const playerConfig = {
  // Base URL of the video embed service
  baseUrl: process.env.NEXT_PUBLIC_PLAYER_BASE_URL || "https://apiplayer.ru",

  // Default playback configurations
  autoplay: true,
  resume: true,

  /**
   * Generate movie iframe embed URL
   */
  getMovieEmbedUrl(id: string): string {
    const base = this.baseUrl;
    const autoplayParam = this.autoplay ? "1" : "0";
    const resumeParam = this.resume ? "1" : "0";
    return `${base}/embed/movie/${id}?autoplay=${autoplayParam}&resume=${resumeParam}&autonext=1&chapters=1`;
  },

  /**
   * Generate TV show or episode iframe embed URL
   */
  getShowEmbedUrl(id: string, season?: number, episode?: number): string {
    const base = this.baseUrl;
    const autoplayParam = this.autoplay ? "1" : "0";
    const resumeParam = this.resume ? "1" : "0";

    if (season !== undefined && episode !== undefined) {
      return `${base}/embed/tv/${id}/${season}/${episode}?autoplay=${autoplayParam}&resume=${resumeParam}&autonext=1&chapters=1`;
    }
    return `${base}/embed/tv/${id}?autoplay=${autoplayParam}&resume=${resumeParam}&autonext=1&chapters=1`;
  }
};
