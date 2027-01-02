import DOMPurify from 'dompurify';
/** The web UI accepts rich local templates but never executable markup. */
export function safeHtml(source:string):string {
  return DOMPurify.sanitize(source,{
    FORBID_TAGS:['script','iframe','object','embed','base','meta','link'],
    FORBID_ATTR:['srcdoc','formaction','xlink:href'],
    ADD_ATTR:['target','rel','aria-label'],
    ALLOW_UNKNOWN_PROTOCOLS:false
  });
}
