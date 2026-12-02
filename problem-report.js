/* Sonelire Problem report: the text behind Copy details and Report a problem.
   It is given only the error, the release and the browser, never app state, so it cannot carry a child's data. */
(function (root) {
  'use strict';
  /* release: {version, commit} from release.json, or null when it could not be loaded.
     page: a fixed page name such as 'Main page' or 'Companion', never the URL, which can carry a Form or Results code. */
  function details({error,release,userAgent,page}){
    const version=release?`${release.version} (commit ${release.commit})`:'release unknown';
    const about=['Sonelire problem report',`Page: ${page}`,`Release: ${version}`,`Browser: ${userAgent}`];
    return (error==null?about:[...about,'',...describe(error)]).join('\n');
  }
  /* error: whatever the page caught, if anything; a rejection's reason can be any value. String() keeps an object's contents out. */
  function describe(error){
    if(error instanceof Error)return [`${error.name}: ${error.message}`,error.stack??''];
    return [String(error)];
  }
  /* Mail clients expect CRLF line breaks in a mailto body (RFC 6068). */
  const reportUrl=text=>`mailto:hello@sonelire.app?subject=${encodeURIComponent('Sonelire problem report')}&body=${encodeURIComponent(text.replace(/\r?\n/g,'\r\n'))}`;
  root.SonelireProblemReport=Object.freeze({details,reportUrl});
})(globalThis);
