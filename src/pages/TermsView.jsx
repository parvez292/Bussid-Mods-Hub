import { memo } from 'react';
import { legacy } from '../utils/legacyHandlers.js';

/**
 * TermsView — migrated 1:1 from the original index.html markup (ids: terms-view).
 * Static markup: rendered once; runtime behaviour is provided by the preserved
 * legacy scripts in public/legacy/, which look elements up by id exactly as before.
 */
function TermsView() {
  return (
    <div id="terms-view" className="view">
      <div className="page-hdr">
        <button
          className="back-btn"
          onClick={legacy(function (event) { goBack() })}
        >
          <i className="fas fa-arrow-left"></i>
        </button>
        {" "}
        <h2>
          {"Terms & Conditions"}
        </h2>
      </div>
      {" "}
      <div className="legal-page">
        <p className="legal-updated">
          সর্বশেষ আপডেট: সেপ্টেম্বর ২০২৬
        </p>
        {" "}
        <h3>
          ১. সেবা গ্রহণ
        </h3>
        {" "}
        <p>
          Bussid Mods Hub ব্যবহার করে আপনি এই শর্তাবলীতে সম্মত হচ্ছেন। এই প্ল্যাটফর্ম Bus Simulator Indonesia (BUSSID) সম্প্রদায়ের জন্য মড, স্কিন, ম্যাপ এবং সংশ্লিষ্ট কনটেন্ট শেয়ার করার একটি কমিউনিটি প্ল্যাটফর্ম।
        </p>
        {" "}
        <h3>
          ২. অ্যাকাউন্ট নিয়ম
        </h3>
        {" "}
        <p>
          প্রতিটি ব্যবহারকারীকে সঠিক তথ্য দিয়ে একাউন্ট তৈরি করতে হবে। নিরাপত্তার স্বার্থে একটি ডিভাইস থেকে সর্বোচ্চ ৩টি অ্যাকাউন্ট ব্যবহার করা যাবে (অ্যাডমিন ব্যতীত)। কোনো নিয়ম লঙ্ঘন করলে অ্যাকাউন্ট সাময়িক বা স্থায়ীভাবে ব্যান করা হতে পারে।
        </p>
        {" "}
        <h3>
          ৩. পোস্ট করার নিয়ম
        </h3>
        {" "}
        <p>
          আপলোড করা প্রতিটি পোস্ট প্রকাশের আগে অ্যাডমিন কর্তৃক পর্যালোচনা করা হয়। ডাউনলোড লিংক শুধুমাত্র অনুমোদিত প্ল্যাটফর্ম (Google Drive, MediaFire, ShareMods, Proton Drive) থেকে দেওয়া যাবে। কপিরাইট লঙ্ঘনকারী, ক্ষতিকর, বা প্রতারণামূলক কনটেন্ট আপলোড করা সম্পূর্ণ নিষিদ্ধ।
        </p>
        {" "}
        <h3>
          ৪. আচরণবিধি
        </h3>
        {" "}
        <p>
          স্প্যাম, হয়রানি, গালিগালাজ বা কাউকে ব্লক করার পরও যোগাযোগের চেষ্টা করা নিষিদ্ধ। এই ধরনের আচরণ রিপোর্ট করার ব্যবস্থা আছে এবং অ্যাডমিন প্রয়োজনে ব্যবস্থা নেবে। আমাদের অটোমেটিক সিস্টেম অনুপযুক্ত ভাষা সেন্সর করে থাকে।
        </p>
        {" "}
        <h3>
          ৫. দায়বদ্ধতা
        </h3>
        {" "}
        <p>
          এই প্ল্যাটফর্মে আপলোড করা মড/কনটেন্টের মান, নিরাপত্তা বা কার্যকারিতার জন্য Bussid Mods Hub দায়ী নয় — এগুলো সংশ্লিষ্ট আপলোডকারীর দায়িত্ব। যেকোনো ফাইল ডাউনলোড করার আগে নিজ দায়িত্বে যাচাই করে নিন।
        </p>
        {" "}
        <h3>
          ৬. পরিষেবা পরিবর্তন
        </h3>
        {" "}
        <p>
          আমরা যেকোনো সময় নোটিশ দিয়ে বা ছাড়াই ফিচার যোগ, পরিবর্তন বা বন্ধ করার অধিকার সংরক্ষণ করি, যার মধ্যে মেইনটেন্যান্স মোডের আওতায় সাময়িক সময়ের জন্য সার্ভিস বন্ধ রাখাও অন্তর্ভুক্ত।
        </p>
      </div>
    </div>
  );
}

export default memo(TermsView);
