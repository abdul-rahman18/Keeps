import {test,expect} from '@playwright/test';
test('transfers a local library between independent desktop and phone browsers',async({browser})=>{
 const computer=await browser.newContext({viewport:{width:1200,height:850}});const phone=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const desktop=await computer.newPage(),mobile=await phone.newPage();await Promise.all([desktop.goto('/'),mobile.goto('/')]);
 await desktop.getByRole('button',{name:'Add account',exact:true}).click();await desktop.getByPlaceholder('e.g. Personal account').fill('Local account');await desktop.getByRole('button',{name:'Create account'}).click();
 await desktop.getByRole('button',{name:'Add save',exact:true}).click();await desktop.locator('textarea').first().fill('https://www.instagram.com/p/Synthetic123/');await desktop.getByRole('button',{name:'Add to library'}).click();
 await desktop.getByRole('button',{name:'Settings',exact:true}).click();await mobile.getByRole('button',{name:'Settings',exact:true}).click();
 await desktop.getByRole('button',{name:'Send from this device'}).click();const offer=desktop.getByRole('textbox',{name:'Offer code'});await expect(offer).toHaveValue(/.+/,{timeout:20000});
 await mobile.getByRole('button',{name:'Receive on this device'}).click();await mobile.getByPlaceholder('Paste the offer code').fill(await offer.inputValue());await mobile.getByRole('button',{name:'Create answer'}).click();const answer=mobile.getByRole('textbox',{name:'Answer code'});await expect(answer).toHaveValue(/.+/,{timeout:20000});
 await desktop.getByPlaceholder('Paste the answer code').fill(await answer.inputValue());await desktop.getByRole('button',{name:'Connect devices'}).click();await expect(desktop.getByRole('button',{name:'Send library'})).toBeVisible({timeout:30000});await desktop.getByRole('button',{name:'Send library'}).click();
 await expect(mobile.getByText('Ready to save')).toBeVisible({timeout:30000});await mobile.getByRole('button',{name:'Save library on this device'}).click();await expect(mobile.getByText('Transfer complete. Your library is on this device.')).toBeVisible();
 await mobile.getByRole('button',{name:'Home',exact:true}).click();await expect(mobile.getByText('1 save',{exact:true})).toBeVisible();await computer.close();await phone.close();
});
