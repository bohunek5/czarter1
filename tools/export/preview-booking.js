(() => {
  'use strict';
  // Review-only fixtures. These quantities and prices do not describe the operator's fleet.
  const STOCK = Object.freeze({boat:1,ebike:3,womens:2,mens:2,sup80:2,sup120:3,helmet:5,vest:4});
  const RATES = Object.freeze({boat:100000,ebike:12000,womens:5000,mens:5000,sup80:6000,sup120:8000});
  const iso = date => date.toISOString().slice(0,10);
  const advance = (day,n) => {const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return iso(d);};
  const warsaw = () => Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Warsaw',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(p=>[p.type,p.value]));
  const today = () => {const p=warsaw();return p.year+'-'+p.month+'-'+p.day;};
  const equipmentMin = () => advance(today(),Number(warsaw().hour)<18?1:2);
  const sampleDays = () => ({boat:advance(today(),5),bikes:advance(today(),8)});
  const stockOn = day => {
    const stock={...STOCK},occupied=sampleDays();
    if(day===occupied.boat || day===advance(occupied.boat,1))stock.boat=0;
    if(day===occupied.bikes){stock.ebike=2;stock.womens=1;stock.helmet=3;}
    return stock;
  };
  const dayValid = day => /^\d{4}-\d{2}-\d{2}$/.test(day||'') && !Number.isNaN(new Date(day+'T12:00:00Z').valueOf()) && iso(new Date(day+'T12:00:00Z'))===day;
  const range = (from,to) => {
    if(!dayValid(from)||!dayValid(to)||to<=from||(new Date(to)-new Date(from))/86400000>62)throw new Error('dates');
    const days=[];for(let day=from;day<to;day=advance(day,1))days.push(day);return days;
  };
  // Called only by the static export's replacement for booking.js call(). No fetch is used.
  window.mhbPreviewCall = async (url,options={}) => {
    const endpoint=new URL(url,location.href);
    if(!endpoint.pathname.endsWith('/__demo/availability') || (options.method&&options.method!=='GET'))throw new Error('closed');
    const days={};for(const day of range(endpoint.searchParams.get('from'),endpoint.searchParams.get('to')))days[day]={stock:stockOn(day),rates:{...RATES}};
    return {open:true,inventory:true,equipmentMin:equipmentMin(),days};
  };
  const init = section => {
    if(section.dataset.demoReady)return;
    const cfg=JSON.parse(section.dataset.mhb||'{}');if(!cfg.demo)return;
    section.dataset.demoReady='1';
    const en=cfg.lang==='en',t=(pl,english)=>en?english:pl;
    const money=new Intl.NumberFormat(en?'en-GB':'pl-PL',{style:'currency',currency:'PLN'});
    const duration=new Intl.NumberFormat(en?'en-GB':'pl-PL',{style:'unit',unit:'day',unitDisplay:'long'});
    const form=section.querySelector('[data-form]'),submit=section.querySelector('.mhb-submit');
    form.removeAttribute('method');form.removeAttribute('action');submit.type='submit';submit.disabled=false;
    section.querySelectorAll('.mhb-person input').forEach(input=>{input.disabled=false;});
    section.querySelectorAll('input[name^="q_"]').forEach(input=>{input.max=String(STOCK[input.name.slice(2)]||0);});
    if(!section.querySelector('[data-total]')){const output=document.createElement('output');output.className='mhb-total';output.dataset.total='';output.setAttribute('aria-live','polite');section.querySelector('.mhb-equipment').append(output);}
    const note=section.querySelector('.preview-note')||document.createElement('p');note.className='preview-note mhb-demo-note';
    note.textContent=t('Wersja robocza do oceny Radka. Kalendarz, liczby sztuk i ceny są przykładowe. Możesz przejść cały wybór i otworzyć pokazowe potwierdzenie. Nie powstaje rezerwacja, nie pobieramy płatności i nie wysyłamy danych.', 'Draft for Radek’s review. Availability, quantities and prices are sample data. Try the full selection flow and open a sample confirmation. No reservation is created, no payment is taken and no data is sent.');
    if(!note.isConnected)section.querySelector('.mhb-heading').after(note);
    const fixtures=document.createElement('details');fixtures.className='mhb-demo-fixtures';
    const summary=document.createElement('summary');summary.textContent=t('Pokaż dane scenariusza testowego','Show the sample scenario');fixtures.append(summary);
    const list=document.createElement('ul');for(const [key,n]of Object.entries(STOCK)){const li=document.createElement('li');const option=section.querySelector('option[value="'+key+'"]');const label=option?.textContent||(key==='helmet'?t('Kaski','Helmets'):t('Kamizelki asekuracyjne','Buoyancy aids'));li.textContent=label+': '+n+(RATES[key]?' · '+money.format(RATES[key]/100)+t('/doba','/day'):t(' · w zestawie',' · included'));list.append(li);}fixtures.append(list);
    const occupied=document.createElement('p');const sample=sampleDays();occupied.textContent=t('Pokazowo zajęta łódź: ','Sample boat reservation: ')+sample.boat+' – '+advance(sample.boat,2)+t(' (dzień zwrotu wolny). Część rowerów zajęta: ',' (return day available). Some bikes occupied on: ')+sample.bikes+'.';fixtures.append(occupied);note.after(fixtures);
    const existingNote=section.querySelector('.mhb-note');if(existingNote)existingNote.textContent=t('Kwota poniżej służy wyłącznie pokazaniu działania koszyka.','The amount below only demonstrates how the basket works.');
    const personal=section.querySelector('.mhb-person');
    if(personal){const hint=document.createElement('p');hint.className='mhb-demo-hint';hint.textContent=t('Dane przykładowe do podglądu — pozostają tylko w tej karcie przeglądarki.','Sample details for this preview — they remain only in this browser tab.');personal.querySelector('h3')?.after(hint);}
    for(const [name,value]of Object.entries({name:t('Gość pokazowy','Sample guest'),email:'gosc@example.test',email_confirm:'gosc@example.test'})){if(form.elements[name]&&!form.elements[name].value)form.elements[name].value=value;}
    if(form.elements.reply){form.elements.reply.required=false;form.elements.reply.checked=true;const label=form.elements.reply.closest('label');if(label)label.hidden=true;}
    const late = () => Boolean(form.elements.from.value&&form.elements.from.value<equipmentMin()&&[...form.querySelectorAll('input[name^="q_"]')].some(i=>i.name!=='q_boat'&&Number(i.value)>0));
    const labelButton=()=>{const text=late()?t('Zobacz podgląd zapytania','Preview enquiry'):t('Zobacz podgląd potwierdzenia','Preview confirmation');if(submit.textContent!==text)submit.textContent=text;};
    new MutationObserver(labelButton).observe(submit,{childList:true,characterData:true,subtree:true});labelButton();
    const dialog=document.createElement('dialog');dialog.className='mhb-demo-dialog';dialog.setAttribute('aria-label',t('Pokazowe potwierdzenie','Sample confirmation'));
    dialog.innerHTML='<button type="button" class="mhb-demo-close"></button><div class="mhb-demo-document"></div>';
    const close=dialog.querySelector('button');close.textContent=t('Zamknij podgląd','Close preview');close.onclick=()=>dialog.close();document.body.append(dialog);
    dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
    const add=(parent,tag,text)=>{const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;};
    form.addEventListener('submit',event=>{
      event.preventDefault();event.stopImmediatePropagation();
      const message=section.querySelector('[data-message]');message.textContent='';
      if(!form.reportValidity())return;
      try{
        const from=form.elements.from.value,to=form.elements.to.value;
        if(from<today())throw new Error('dates');
        const days=range(from,to),cart={};
        for(const input of form.querySelectorAll('input[name^="q_"]')){const quantity=Number(input.value),key=input.name.slice(2);if(!Number.isInteger(quantity)||quantity<0||quantity>STOCK[key])throw new Error('items');if(quantity)cart[key]=quantity;}
        if(!Object.keys(cart).length)throw new Error('items');
        const demand={...cart,helmet:(cart.ebike||0)+(cart.womens||0)+(cart.mens||0),vest:(cart.sup80||0)+(cart.sup120||0)};
        for(const day of days){const available=stockOn(day);for(const [key,n]of Object.entries(demand))if(n>available[key])throw new Error('full');}
        if(form.elements.email.value.trim().toLowerCase()!==form.elements.email_confirm.value.trim().toLowerCase())throw new Error('details');
        const doc=dialog.querySelector('.mhb-demo-document');doc.replaceChildren();
        add(doc,'p',t('PODGLĄD • DANE PRZYKŁADOWE','PREVIEW • SAMPLE DATA')).className='mhb-demo-stamp';
        add(doc,'h2',late()?t('Podgląd zapytania o sprzęt','Sample equipment enquiry'):t('Podgląd potwierdzenia rezerwacji','Sample booking confirmation'));
        add(doc,'p',t('To dokument pokazowy. Nic nie zostało zarezerwowane ani opłacone. Nie wysłano wiadomości ani danych kontaktowych.','This is a sample document. Nothing has been booked or paid for. No message or contact details have been sent.'));
        if(late())add(doc,'p',t('Minęła godzina 18:00 dnia poprzedniego. W docelowym systemie taki wybór będzie zapytaniem wymagającym uzgodnienia dostawy — bez natychmiastowej płatności.','The previous-day 18:00 deadline has passed. In the final system this selection will be an enquiry requiring delivery confirmation, with no immediate payment.'));
        add(doc,'p','RAD’LIGHT · www.czartergizycko.pl');add(doc,'p',t('Odbiór i zwrot: port Sztynort','Pick-up and return: Sztynort marina'));add(doc,'p',from+' – '+to+' · '+duration.format(days.length));
        const lines=document.createElement('ul');for(const [key,n]of Object.entries(cart)){const name=section.querySelector('option[value="'+key+'"]')?.textContent||key;add(lines,'li',name+' × '+n);}doc.append(lines);
        if(demand.helmet)add(doc,'p',t('Kaski w zestawie: ','Included helmets: ')+demand.helmet);if(demand.vest)add(doc,'p',t('Kamizelki asekuracyjne w zestawie: ','Included buoyancy aids: ')+demand.vest);
        const total=days.length*Object.entries(cart).reduce((sum,[key,n])=>sum+RATES[key]*n,0);add(doc,'p',t('Kwota przykładowa: ','Sample total: ')+money.format(total/100)).className='mhb-demo-amount';
        add(doc,'p',t('Dane w tym podglądzie: ','Details in this preview: ')+form.elements.name.value+' · '+form.elements.email.value);
        add(doc,'p',t('Kontakt: 730 026 007 · rezerwacje@mazury.holiday','Contact: +48 730 026 007 · rezerwacje@mazury.holiday'));
        const logos=document.createElement('img');logos.src=cfg.demoFundingLogo||new URL('../front/assets/fundusze.png',location.href).href;logos.alt=t('Fundusze Europejskie, Rzeczpospolita Polska, Warmia i Mazury, Unia Europejska','European Funds, Republic of Poland, Warmia and Mazury, European Union');logos.className='mhb-demo-logos';doc.append(logos);
        dialog.showModal();close.focus();
      }catch(error){message.textContent=error.message==='full'?t('W scenariuszu pokazowym brakuje sprzętu lub wyposażenia. Zmień daty albo liczbę sztuk.','The sample inventory does not have enough equipment or safety gear. Change the dates or quantities.'):error.message==='details'?t('Oba adresy e-mail muszą się zgadzać.','The email addresses must match.'):t('Sprawdź zakres dat i wybierz poprawne liczby sztuk.','Check the date range and quantities.');message.focus();}
    },true);
  };
  const style=document.createElement('style');style.textContent='.mhb-demo-note{border-left:4px solid #8a650f;padding:1rem;background:#fff8e8;color:#403319}.mhb-demo-fixtures{margin:0 0 1.5rem;padding:.75rem 1rem;border:1px solid #bac9c4;border-radius:.5rem;font:inherit}.mhb-demo-fixtures summary{cursor:pointer;font-weight:600}.mhb-demo-fixtures ul{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:.3rem 1.5rem;margin-block:1rem}.mhb-demo-hint{font-size:.95rem;line-height:1.5}.mhb-demo-dialog{position:fixed;inset:0;margin:auto;box-sizing:border-box;overflow:auto;width:min(720px,calc(100vw - 2rem));max-height:88dvh;border:0;border-radius:1rem;padding:1.5rem;color:#173b39;background:#fff;font:1rem/1.6 Arial,sans-serif;box-shadow:0 1rem 5rem #0005}.mhb-demo-dialog::backdrop{background:#102e34aa}.mhb-demo-close{display:block;margin-left:auto;border:1px solid #173b39;background:#fff;color:#173b39;border-radius:.4rem;padding:.6rem 1rem;font:inherit;cursor:pointer}.mhb-demo-stamp{color:#755500;font-weight:700;letter-spacing:.04em}.mhb-demo-dialog h2{font-size:1.6rem;line-height:1.2}.mhb-demo-amount{font-size:1.2rem;font-weight:700}.mhb-demo-logos{display:block;width:100%;max-width:640px;height:auto;margin-top:1.5rem}.mhb[data-demo-ready] [data-progress][hidden],.mhb[data-demo-ready] .mhb-person label[hidden]{display:none}@media(max-width:600px){.mhb[data-demo-ready] .mhb-progress{width:100%;min-width:0;box-sizing:border-box;align-items:stretch;gap:3px}.mhb[data-demo-ready] .mhb-progress li{flex:1 1 0;min-width:0;flex-direction:column;gap:4px;padding:8px 3px;text-align:center;white-space:normal;overflow-wrap:anywhere;font-size:.875rem;line-height:1.35}.mhb[data-demo-ready] .mhb-progress li b{flex-shrink:0}.mhb-demo-fixtures ul{grid-template-columns:minmax(0,1fr);padding-left:1.25rem}}';document.head.append(style);
  const boot=()=>document.querySelectorAll('[data-mhb]').forEach(init);if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
