import React, { useState } from 'react';
import { X, HelpCircle, Phone, MessageSquare, Mail, ShieldCheck, ChevronDown, Clock, AlertTriangle, FileText, CheckCircle2, Award, Sparkles, MapPin, User } from 'lucide-react';

export default function HelpCenterModal({ onClose, onOpenPayment, onOpenBooking }) {
  const [activeFaq, setActiveFaq] = useState(0);

  const founderName = 'Amit Verma';
  const founderPhone = '+91 76199 17057';
  const founderEmail = 'amitpatel42203@gmail.com';

  const coFounderName = 'Abhishek Verma';
  const coFounderPhone = '+91 7408989182';

  const helpTopics = [
    {
      title: 'How does Vacation Reservation & 20% Token work?',
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-400" />,
      answer:
        'To reserve any vacation package or private cab, you only need to pay a 20% advance token via our secure UPI QR. The remaining 80% balance is paid comfortably on arrival during your hotel check-in or cab pickup. Once your 20% token is verified, you receive your official confirmed voucher and E-Ticket with QR code instantly.'
    },
    {
      title: 'Payment Guide: Where do I find the 12-digit UTR Number?',
      icon: <ShieldCheck className="w-4 h-4 text-emerald-400" />,
      answer:
        'When you make a payment in Google Pay, PhonePe, Paytm, BHIM, or Cred, open the payment receipt details. Look for "UPI Transaction ID" or "UTR" (a 12-digit number like 412984920194). Enter this number into the payment verification box to instantly unlock your confirmed E-Ticket PDF.'
    },
    {
      title: 'What is the Cancellation & 100% Refund Policy?',
      icon: <Award className="w-4 h-4 text-amber-400" />,
      answer:
        'We offer a traveler-first refund policy: 100% full refund for cancellations made 15+ days prior, 75% for 7-14 days prior, and 50% for 3-6 days prior. If your trip cannot proceed due to severe mountain weather, snow blockages, landslides, or flight disruptions, you receive 100% full refund protection or free rescheduling to future dates.'
    },
    {
      title: 'What vehicles are provided and are drivers experienced?',
      icon: <MapPin className="w-4 h-4 text-cyan-400" />,
      answer:
        'All our vehicles (Sedans, Toyota Innova Crysta, 4x4 SUVs, and Luxury Tempo Travellers) are commercially registered and fitness certified. Every chauffeur is professionally verified with 8+ years of hill and highway experience, acting as your trusted local concierge.'
    },
    {
      title: 'Permits: Passes, Border Clearances & Spiritual Circuits',
      icon: <FileText className="w-4 h-4 text-purple-400" />,
      answer:
        'Our operations desk manages transit permits, Green Tax clearances, and state border tolls directly. For sacred circuits like Char Dham, Kedarnath and Badrinath, we assist with biometric registration passes and helicopter ticket guidance.'
    },
    {
      title: '24/7 On-Ground Support & Medical Preparedness',
      icon: <AlertTriangle className="w-4 h-4 text-rose-400" />,
      answer:
        'Our ground operations desks in Shimla, Manali, Rishikesh, and partner locations operate around the clock. For high-altitude circuits (Spiti, Ladakh, Kedarnath), emergency first-aid kits and portable oxygen support are available.'
    }
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/85 backdrop-blur-xl flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div id="help-center-modal" className="relative w-full max-w-3xl bg-slate-900 border border-teal-500/30 rounded-3xl overflow-hidden shadow-2xl shadow-black/95 my-6 flex flex-col max-h-[90vh]">

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-slate-950/80 border border-white/20 text-slate-300 hover:text-white hover:bg-slate-800 flex items-center justify-center transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="p-6 sm:p-8 bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950/40 border-b border-white/10 shrink-0">
          <div className="inline-flex items-center gap-2 text-emerald-400 font-bold text-xs tracking-wider uppercase bg-emerald-500/10 px-3.5 py-1.5 rounded-full border border-emerald-500/20 mb-2">
            <Sparkles className="w-3.5 h-3.5" /> 24/7 Concierge & Traveler Support
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-white font-['Outfit'] tracking-tight">
            HIM YTRA Help Center
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
            Everything you need for booking, payments, cancellations, permits, E-Tickets, and 24/7 global travel support.
          </p>

          {/* Founder & Co-Founder Direct Line Banner */}
          <div className="mt-4 p-3.5 rounded-2xl bg-slate-950/80 border border-emerald-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase font-bold text-slate-400">Founder:</span>
                <strong className="text-white font-bold">{founderName}</strong>
                <a href={`tel:${founderPhone}`} className="text-emerald-400 font-bold hover:underline">{founderPhone}</a>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] uppercase font-bold text-slate-400">Co-Founder:</span>
                <strong className="text-white font-bold">{coFounderName}</strong>
                <a href={`tel:${coFounderPhone}`} className="text-amber-400 font-bold hover:underline">{coFounderPhone}</a>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <a
                href={`tel:${founderPhone}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-xs transition shadow-md shadow-emerald-500/20"
              >
                <Phone className="w-3.5 h-3.5" /> Call Founder
              </a>
              <a
                href={`https://wa.me/917619917057?text=${encodeURIComponent('Hello Amit Verma! I need assistance regarding my HIM YTRA holiday booking.')}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition shadow-md shadow-emerald-500/20"
              >
                <MessageSquare className="w-3.5 h-3.5" /> WhatsApp
              </a>
            </div>
          </div>
        </div>

        {/* Modal Body / FAQs */}
        <div className="p-6 sm:p-8 space-y-6 overflow-y-auto flex-1">

          {/* Quick Action Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-4 rounded-2xl bg-slate-950/60 border border-white/10 space-y-1.5">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
              <h4 className="font-bold text-white text-sm">24/7 Operations</h4>
              <p className="text-slate-400 text-[11px]">Active assistance at all domestic & worldwide destinations.</p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950/60 border border-white/10 space-y-1.5">
              <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <h4 className="font-bold text-white text-sm">Instant Verified E-Tickets</h4>
              <p className="text-slate-400 text-[11px]">QR-verified official confirmation PDF with executive signatures.</p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950/60 border border-white/10 space-y-1.5">
              <div className="w-7 h-7 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center">
                <Award className="w-4 h-4" />
              </div>
              <h4 className="font-bold text-white text-sm">Verified Local Experts</h4>
              <p className="text-slate-400 text-[11px]">Native drivers and certified guides for authentic journeys.</p>
            </div>
          </div>

          {/* Frequently Asked Help Topics Accordion */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
              <HelpCircle className="w-4 h-4" /> Frequently Asked Help Topics
            </h3>

            <div className="space-y-2.5">
              {helpTopics.map((topic, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-slate-950/80 border border-white/10 overflow-hidden transition"
                >
                  <button
                    onClick={() => setActiveFaq(activeFaq === idx ? -1 : idx)}
                    className="faq-question-btn w-full p-4 text-left flex items-center justify-between gap-3 text-xs sm:text-sm font-bold text-white hover:text-emerald-300 transition cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      {topic.icon}
                      <span className="faq-question-text">{topic.title}</span>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 transition-transform duration-200 shrink-0 ${activeFaq === idx ? 'rotate-180 text-emerald-400' : ''
                        }`}
                    />
                  </button>

                  {activeFaq === idx && (
                    <div className="faq-answer-box px-4 pb-4 pt-2 text-xs text-slate-300 leading-relaxed border-t border-white/10 bg-slate-950/40">
                      {topic.answer}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Quick Help Channels */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950/50 to-slate-950 border border-emerald-500/30 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="space-y-0.5 text-center sm:text-left">
              <h4 className="font-bold text-white text-sm">Still have questions?</h4>
              <p className="text-slate-400 text-[11px]">Contact Founder Amit Verma or Co-Founder Abhishek Verma directly.</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`mailto:${founderEmail}`}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center gap-1.5 transition"
              >
                <Mail className="w-3.5 h-3.5 text-emerald-400" />
                <span>Email Us</span>
              </a>
              <a
                href={`https://wa.me/917619917057`}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>WhatsApp Help</span>
              </a>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
