import { FaFacebook, FaTwitter, FaInstagram } from 'react-icons/fa';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <div className="site-footer__brand">
          <Link to="/" className="site-logo site-logo--white">
            Tr<span className="site-logo__i">i</span>angle
          </Link>
          <div className="site-footer__slogan">
            <p>Try and Go</p>
            <p>開啟你的英語之門，通向精通之路</p>
          </div>
        </div>

        <div className="site-footer__links">
          <div className="footer-col">
            <h6>首頁</h6>
            <ul>
              <li><Link to="/explore">精選課程</Link></li>
              <li><Link to="/explore?sort=popular">熱門課程</Link></li>
            </ul>
          </div>
          <div className="footer-col footer-col--wide">
            <h6>尋找課程</h6>
            <div className="footer-col__split">
              <ul>
                <li><Link to="/explore?type=影音課">影音課</Link></li>
                <li><Link to="/explore?type=直播課">直播課</Link></li>
                <li><Link to="/explore?type=演講">演講</Link></li>
                <li><Link to="/explore?type=說明會">說明會</Link></li>
              </ul>
              <ul>
                <li><Link to="/explore?dept=生活英文">生活英文</Link></li>
                <li><Link to="/explore?dept=旅遊英文">旅遊英文</Link></li>
                <li><Link to="/explore?dept=商務英文">商務英文</Link></li>
                <li><Link to="/explore?dept=學術英文">學術英文</Link></li>
                <li><Link to="/explore?dept=檢定英文">檢定英文</Link></li>
                <li><Link to="/explore?dept=時事英文">時事英文</Link></li>
              </ul>
            </div>
          </div>
          <div className="footer-col">
            <h6>FAQ</h6>
            <ul>
              <li><Link to="/FAQ?category=common">常見問題</Link></li>
              <li><Link to="/FAQ?category=how-to-learn">如何在平台上學習</Link></li>
              <li><Link to="/FAQ?category=account">帳號與個人檔案</Link></li>
              <li><Link to="/FAQ?category=purchase">購買課程</Link></li>
              <li><Link to="/FAQ?category=notification">訊息通知</Link></li>
              <li><Link to="/FAQ?category=start-course">如何開課</Link></li>
            </ul>
          </div>
          <div className="footer-col">
            <h6>關於</h6>
            <ul>
              <li><Link to="/about#origin">平台緣起</Link></li>
              <li><Link to="/about#concept">品牌理念</Link></li>
              <li><Link to="/about#team">設計團隊</Link></li>
              <li><Link to="/about#privacy">隱私權政策</Link></li>
              <li><Link to="/about#terms">使用者條款</Link></li>
            </ul>
          </div>
          <div className="footer-col">
            <h6>聯絡我們</h6>
            <ul>
              <li><Link to="/contact">線上客服</Link></li>
              <li><Link to="/contact">企業合作</Link></li>
              <li><Link to="/contact">媒體聯繫</Link></li>
              <li><Link to="/contact">校園方案</Link></li>
            </ul>
          </div>
        </div>

        <div className="site-footer__social">
          <a href="https://wangrochel.wixsite.com/cydesign2021" aria-label="Facebook"><FaFacebook size={28} /></a>
          <a href="https://wangrochel.wixsite.com/cydesign2021" aria-label="Twitter"><FaTwitter size={28} /></a>
          <a href="https://wangrochel.wixsite.com/cydesign2021" aria-label="Instagram"><FaInstagram size={28} /></a>
        </div>
      </div>
    </footer>
  );
}
