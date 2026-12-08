import React,{Children,forwardRef,isValidElement} from 'react';
import {Button} from '@astryxdesign/core/Button';

function readableText(children){
  return Children.toArray(children).map(child=>{
    if(typeof child==='string'||typeof child==='number')return String(child);
    return isValidElement(child)?readableText(child.props.children):'';
  }).join(' ').replace(/\s+/g,' ').trim();
}

// Keep native form, focus, event and ARIA contracts while Astryx owns the button.
const WorkshopButton=forwardRef(function WorkshopButton({
  children,className='',type='button',disabled=false,variant,size,...props
},ref){
  const classes=className.split(/\s+/);
  const primary=classes.includes('primary');
  const iconOnly=classes.includes('icon-button');
  const card=classes.includes('question-content-button');
  const label=props['aria-label']||readableText(children);
  const selected=props['aria-pressed']===true||props['aria-pressed']==='true';
  const visualVariant=variant||(primary||selected?'primary':iconOnly||classes.includes('qr-button')?'secondary':'ghost');
  return <Button {...props} ref={ref} type={type} className={className}
    label={label} variant={visualVariant} size={size||(primary?'md':'sm')}
    isDisabled={disabled} disabled={disabled||undefined}
    isIconOnly={iconOnly} icon={iconOnly?children:undefined}
    data-kyowon-astryx="0.7.17">
    {iconOnly?undefined:<span className={'kw-button-content'+(card?' kw-button-content-block':'')}>{children}</span>}
  </Button>;
});
export default WorkshopButton;
