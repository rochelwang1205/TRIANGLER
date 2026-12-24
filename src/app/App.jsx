import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { AppProviders } from '@/app/providers';
import ScrollToTop from '@/components/ScrollToTop';
import PageTitle from '@/components/PageTitle';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import ErrorBoundary from '@/components/ErrorBoundary';
import ProtectedRoute from '@/components/ProtectedRoute';
import Home from '@/features/home/pages/Home';
import { ROLES } from '@/features/auth/constants/roles';
import LoadingScreen from '@/components/LoadingScreen';
import NotFound from '@/components/NotFound';

const Explore = lazy(() => import('@/features/courses/pages/Explore'));
const ResetPassword = lazy(() => import('@/features/auth/pages/ResetPassword'));
const FAQ = lazy(() => import('@/features/faq/pages/FAQ'));
const About = lazy(() => import('@/features/marketing/pages/About'));
const Contact = lazy(() => import('@/features/marketing/pages/Contact'));
const RecommendStart = lazy(() => import('@/features/recommend/pages/RecommendStart'));
const RecommendQuiz = lazy(() => import('@/features/recommend/pages/RecommendQuiz'));
const RecommendLoading = lazy(() => import('@/features/recommend/pages/RecommendLoading'));
const RecommendResult = lazy(() => import('@/features/recommend/pages/RecommendResult'));
const Cart = lazy(() => import('@/features/cart/pages/Cart'));
const Checkout = lazy(() => import('@/features/cart/pages/Checkout'));
const PaymentProcessing = lazy(() => import('@/features/cart/pages/PaymentProcessing'));
const PaymentResult = lazy(() => import('@/features/cart/pages/PaymentResult'));
const CourseDetail = lazy(() => import('@/features/courses/pages/CourseDetail'));
const Profile = lazy(() => import('@/features/profile/pages/Profile'));
const TeacherDashboard = lazy(() => import('@/features/teacher/pages/TeacherDashboard'));
const CourseEditor = lazy(() => import('@/features/teacher/pages/CourseEditor'));
const CourseReviews = lazy(() => import('@/features/teacher/pages/CourseReviews'));
const CourseStudents = lazy(() => import('@/features/teacher/pages/CourseStudents'));
const AdminDashboard = lazy(() => import('@/features/admin/pages/AdminDashboard'));
const CourseReview = lazy(() => import('@/features/admin/pages/CourseReview'));
const OrderManagement = lazy(() => import('@/features/admin/pages/OrderManagement'));
const UserManagement = lazy(() => import('@/features/admin/pages/UserManagement'));
const PaymentManagement = lazy(() => import('@/features/admin/pages/PaymentManagement'));
const CouponManagement = lazy(() => import('@/features/admin/pages/CouponManagement'));
const TagManagement = lazy(() => import('@/features/admin/pages/TagManagement'));
const AnnouncementManagement = lazy(() => import('@/features/admin/pages/AnnouncementManagement'));
const AdManagement = lazy(() => import('@/features/admin/pages/AdManagement'));
const Learn = lazy(() => import('@/features/learning/pages/Learn'));
const Settings = lazy(() => import('@/features/settings/pages/Settings'));
const Notifications = lazy(() => import('@/features/notifications/pages/Notifications'));

function App() {
  return (
    <AppProviders>
      <div className="App">
        <ScrollToTop />
        <PageTitle />
        <Navbar />
        <ErrorBoundary>
          <Suspense fallback={<main><LoadingScreen /></main>}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/explore" element={<Explore />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/FAQ" element={<FAQ />} />
              <Route path="/about" element={<About />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/teacher" element={
                <ProtectedRoute allowedRoles={[ROLES.TEACHER]}>
                  <TeacherDashboard />
                </ProtectedRoute>
              } />
              <Route path="/teacher/courses/:id/edit" element={
                <ProtectedRoute allowedRoles={[ROLES.TEACHER]}>
                  <CourseEditor />
                </ProtectedRoute>
              } />
              <Route path="/teacher/courses/:id/students" element={
                <ProtectedRoute allowedRoles={[ROLES.TEACHER]}>
                  <CourseStudents />
                </ProtectedRoute>
              } />
              <Route path="/teacher/courses/:id/reviews" element={
                <ProtectedRoute allowedRoles={[ROLES.TEACHER]}>
                  <CourseReviews />
                </ProtectedRoute>
              } />
              <Route path="/admin" element={
                <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
                  <AdminDashboard />
                </ProtectedRoute>
              } />
              <Route path="/admin/courses" element={
                <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
                  <CourseReview />
                </ProtectedRoute>
              } />
              <Route path="/admin/orders" element={
                <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
                  <OrderManagement />
                </ProtectedRoute>
              } />
              <Route path="/admin/users" element={
                <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
                  <UserManagement />
                </ProtectedRoute>
              } />
              <Route path="/admin/payments" element={
                <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
                  <PaymentManagement />
                </ProtectedRoute>
              } />
              <Route path="/admin/coupons" element={
                <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
                  <CouponManagement />
                </ProtectedRoute>
              } />
              <Route path="/admin/tags" element={
                <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
                  <TagManagement />
                </ProtectedRoute>
              } />
              <Route path="/admin/announcements" element={
                <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
                  <AnnouncementManagement />
                </ProtectedRoute>
              } />
              <Route path="/admin/ads" element={
                <ProtectedRoute allowedRoles={[ROLES.ADMIN]}>
                  <AdManagement />
                </ProtectedRoute>
              } />
              <Route path="/learn/:courseId" element={<Learn />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/recommend" element={<RecommendStart />} />
              <Route path="/recommend/quiz/:step" element={<RecommendQuiz />} />
              <Route path="/recommend/loading" element={<RecommendLoading />} />
              <Route path="/recommend/result" element={<RecommendResult />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/checkout/processing" element={<PaymentProcessing />} />
              <Route path="/checkout/:status" element={<PaymentResult />} />
              <Route path="/course/:id" element={<CourseDetail />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
        <Footer />
      </div>
    </AppProviders>
  );
}

export default App;
