// The portfolio, education and engineering-notes pages, loaded together as one page module (see pageModules.ts):
// they share the collection layout and are small, so one download covers moving between them.
// App checks project addresses with inTrack from here, so the portfolio data stays in this module's download.
export { inTrack } from '../content/portfolio'
export { default as EducationPage } from './Education'
export { default as EngineeringNotesPage } from './EngineeringNotes'
export { default as PortfolioHome } from './PortfolioHome'
export { default as PortfolioTrackPage } from './PortfolioTrack'
