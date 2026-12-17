import BackgroundEffects from './components/Effects/BackgroundEffects.jsx';
import LoadingScreen from './components/Screens/LoadingScreen.jsx';
import BannedScreen from './components/Screens/BannedScreen.jsx';
import VerificationScreen from './components/Screens/VerificationScreen.jsx';
import MaintenanceScreen from './components/Screens/MaintenanceScreen.jsx';
import DeviceLimitScreen from './components/Screens/DeviceLimitScreen.jsx';
import AuthScreen from './components/Screens/AuthScreen.jsx';
import Topbar from './components/Navbar/Topbar.jsx';
import PullToRefreshLoader from './components/common/PullToRefreshLoader.jsx';
import TutorialListView from './pages/TutorialListView.jsx';
import TutorialVideoView from './pages/TutorialVideoView.jsx';
import HomeView from './pages/HomeView.jsx';
import DetailView from './pages/DetailView.jsx';
import CreateView from './pages/CreateView.jsx';
import ProfileView from './pages/ProfileView.jsx';
import EditProfileView from './pages/EditProfileView.jsx';
import MyPostsView from './pages/MyPostsView.jsx';
import SearchView from './pages/SearchView.jsx';
import LeaderboardView from './pages/LeaderboardView.jsx';
import FavoritesView from './pages/FavoritesView.jsx';
import UserView from './pages/UserView.jsx';
import NotificationsView from './pages/NotificationsView.jsx';
import MessagesView from './pages/MessagesView.jsx';
import ChatView from './pages/ChatView.jsx';
import ChatOptionsModal from './components/Modals/ChatOptionsModal.jsx';
import MessageActionModal from './components/Modals/MessageActionModal.jsx';
import MessageEditModal from './components/Modals/MessageEditModal.jsx';
import PrivacyView from './pages/PrivacyView.jsx';
import TermsView from './pages/TermsView.jsx';
import AboutView from './pages/AboutView.jsx';
import ContactView from './pages/ContactView.jsx';
import AdminView from './pages/AdminView.jsx';
import LiveSupportFab from './components/Support/LiveSupportFab.jsx';
import LiveSupportView from './components/Support/LiveSupportView.jsx';
import BottomNav from './components/Navbar/BottomNav.jsx';
import ScrollTopButton from './components/common/ScrollTopButton.jsx';
import Toast from './components/common/Toast.jsx';
import Lightbox from './components/common/Lightbox.jsx';
import ConfirmModal from './components/Modals/ConfirmModal.jsx';
import ShareOverlay from './components/Modals/ShareOverlay.jsx';
import NewMessageModal from './components/Modals/NewMessageModal.jsx';
import NoticeModal from './components/Modals/NoticeModal.jsx';
import ReportModal from './components/Modals/ReportModal.jsx';
import UserModal from './components/Modals/UserModal.jsx';
import PostModal from './components/Modals/PostModal.jsx';
import AdminReviewModal from './components/Modals/AdminReviewModal.jsx';
import ChatModal from './components/Modals/ChatModal.jsx';
import LiveSupportAdminModal from './components/Modals/LiveSupportAdminModal.jsx';
import ProfileCardModal from './components/Modals/ProfileCardModal.jsx';
import DeleteAccountModal from './components/Modals/DeleteAccountModal.jsx';
import OfflineScreen from './components/Screens/OfflineScreen.jsx';

/**
 * App — the original <body> markup, composed in the original DOM order.
 * (#app and #main wrappers are kept so every CSS selector and every
 * getElementById() call in the preserved legacy scripts keeps working.)
 */
export default function App() {
  return (
    <>
      <BackgroundEffects />
      <LoadingScreen />
      <BannedScreen />
      {/* ── VERIFICATION SCREEN ── */}
      <VerificationScreen />
      <MaintenanceScreen />
      <DeviceLimitScreen />
      <AuthScreen />
      <div id="app" style={{ display: "none" }}>
        <Topbar />
        <div id="main">
          {/* Pull to refresh loader */}
          <PullToRefreshLoader />
          {/* ── TUTORIAL LIST VIEW ── */}
          <TutorialListView />
          {/* ── TUTORIAL VIDEO VIEW ── */}
          <TutorialVideoView />
          <HomeView />
          <DetailView />
          <CreateView />
          <ProfileView />
          <EditProfileView />
          <MyPostsView />
          <SearchView />
          <LeaderboardView />
          <FavoritesView />
          <UserView />
          <NotificationsView />
          <MessagesView />
          <ChatView />
          <ChatOptionsModal />
          <MessageActionModal />
          <MessageEditModal />
          <PrivacyView />
          <TermsView />
          <AboutView />
          <ContactView />
          <AdminView />
        </div>
        {/* V6.1.1: app-logo floating button (#live-support-fab keeps its original id so every existing show/hide rule keeps working) + radial menu */}
        <LiveSupportFab />
        <LiveSupportView />
        <BottomNav />
      </div>
      <ScrollTopButton />
      <Toast />
      <Lightbox />
      <ConfirmModal />
      <ShareOverlay />
      <NewMessageModal />
      <NoticeModal />
      <ReportModal />
      <UserModal />
      <PostModal />
      <AdminReviewModal />
      <ChatModal />
      <LiveSupportAdminModal />
      <ProfileCardModal />
      <DeleteAccountModal />
      {/* ── BEAUTIFUL OFFLINE SCREEN ── */}
      <OfflineScreen />
    </>
  );
}
