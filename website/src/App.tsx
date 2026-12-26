import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import HomePage from './pages/HomePage'
import SearchPage from './pages/SearchPage'
import ExpressionPage from './pages/ExpressionPage'
import ConvertPage from './pages/ConvertPage'
import CircosPage from './pages/CircosPage'
import TraitAtlasPage from './pages/TraitAtlasPage'
import NetworkPage from './pages/NetworkPage'
import GenomeMapPage from './pages/GenomeMapPage'
import {
  GwasPage, QtlPage, MetaQtlPage, HotspotsPage, GenesPage,
  LiteraturePage, StatisticsPage, DownloadsPage, UsefulLinksPage,
} from './pages/DataPages'
import {
  ManhattanPage, SyntenyPage, PangenomePage, PedigreePage, LinkageMapsPage, MultiTraitPage,
} from './pages/SoybeanParityPages'

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/expression" element={<ExpressionPage />} />
        <Route path="/convert" element={<ConvertPage />} />
        <Route path="/circos" element={<CircosPage />} />
        <Route path="/manhattan" element={<ManhattanPage />} />
        <Route path="/synteny" element={<SyntenyPage />} />
        <Route path="/pangenome" element={<PangenomePage />} />
        <Route path="/pedigree" element={<PedigreePage />} />
        <Route path="/linkage-maps" element={<LinkageMapsPage />} />
        <Route path="/multi-trait" element={<MultiTraitPage />} />
        <Route path="/trait-atlas" element={<TraitAtlasPage />} />
        <Route path="/network" element={<NetworkPage />} />
        <Route path="/map" element={<GenomeMapPage />} />
        <Route path="/gwas" element={<GwasPage />} />
        <Route path="/qtl" element={<QtlPage />} />
        <Route path="/metaqtl" element={<MetaQtlPage />} />
        <Route path="/hotspots" element={<HotspotsPage />} />
        <Route path="/genes" element={<GenesPage />} />
        <Route path="/literature" element={<LiteraturePage />} />
        <Route path="/statistics" element={<StatisticsPage />} />
        <Route path="/downloads" element={<DownloadsPage />} />
        <Route path="/links" element={<UsefulLinksPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  )
}
