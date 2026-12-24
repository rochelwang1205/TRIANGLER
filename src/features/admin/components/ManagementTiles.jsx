import { Link } from 'react-router-dom';
import { MdCampaign, MdFactCheck, MdLocalOffer, MdPeople, MdPayment, MdReceiptLong, MdSell, MdNotificationsActive } from 'react-icons/md';

const TILES = [
  { to: '/admin/ads', icon: MdCampaign, label: '廣告管理' },
  { to: '/admin/courses', icon: MdFactCheck, label: '課程審核' },
  { to: '/admin/users', icon: MdPeople, label: '用戶管理' },
  { to: '/admin/payments', icon: MdPayment, label: '支付系統管理' },
  { to: '/admin/coupons', icon: MdLocalOffer, label: '優惠碼管理' },
  { to: '/admin/tags', icon: MdSell, label: '編輯標籤' },
  { to: '/admin/announcements', icon: MdNotificationsActive, label: '編輯平台通知' },
  { to: '/admin/orders', icon: MdReceiptLong, label: '訂單管理' },
];

export default function ManagementTiles() {
  return (
    <div className="management-tiles">
      {TILES.map(({ to, icon: Icon, label }) => (
        <Link key={to} to={to} className="management-tile">
          <Icon size={32} />
          <span>{label}</span>
        </Link>
      ))}
    </div>
  );
}
